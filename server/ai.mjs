import {
  buildInsightFacts,
  buildRuleInsights,
  INSIGHT_ICONS,
  INSIGHT_TONES,
} from '../js/insights.js';

export const AI_FALLBACK_NOTICE =
  'The AI summary is unavailable right now, so this briefing was generated from workspace rules.';

const ICON_SET = new Set(INSIGHT_ICONS);
const TONE_SET = new Set(INSIGHT_TONES);

const SYSTEM_PROMPT = [
  'You write concise executive briefings for a SaaS analytics dashboard.',
  'Use only the numbers in the supplied workspace facts; never invent data.',
  'Write in plain, direct English. No hype, no emojis, no markdown.',
  'Return one JSON object and nothing else, using exactly this shape:',
  '{"headline":"...","summary":"...","highlights":[{"title":"...","detail":"...","tone":"positive|neutral|warning|negative","icon":"..."}]}',
  'Rules: headline <= 90 characters; summary <= 2 sentences and <= 360 characters; exactly 4 highlights.',
  `Each highlight: title <= 40 characters, detail <= 220 characters, tone one of ${INSIGHT_TONES.join(', ')}, icon one of ${INSIGHT_ICONS.join(', ')}.`,
  'Cover revenue momentum, conversion, acquisition channels, and project delivery in that order.',
].join(' ');

function cleanText(value, { min, max }) {
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/\s+/g, ' ');
  if (text.length < min || text.length > max) return null;
  return text;
}

/** Pulls a JSON object out of a model reply, tolerating code fences or stray prose. */
export function parseModelContent(content) {
  const text = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }
    throw new SyntaxError('Model reply did not contain JSON.');
  }
}

/**
 * Validates the model's JSON against the briefing shape. Returns null when
 * anything is off so the caller can fall back to the deterministic rules.
 */
export function normalizeAiInsights(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const headline = cleanText(raw.headline, { min: 8, max: 110 });
  const summary = cleanText(raw.summary, { min: 20, max: 380 });
  if (!headline || !summary) return null;
  if (!Array.isArray(raw.highlights) || raw.highlights.length < 3 || raw.highlights.length > 5) {
    return null;
  }

  const highlights = [];
  for (const item of raw.highlights) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const title = cleanText(item.title, { min: 2, max: 50 });
    const detail = cleanText(item.detail, { min: 12, max: 240 });
    if (!title || !detail || !TONE_SET.has(item.tone) || !ICON_SET.has(item.icon)) return null;
    highlights.push({ title, detail, tone: item.tone, icon: item.icon });
  }

  return { headline, summary, highlights };
}

async function requestAiInsight(ai, facts) {
  let response;
  try {
    response = await fetch(`${ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey}`,
      },
      body: JSON.stringify({
        model: ai.model,
        temperature: 0.2,
        max_tokens: 700,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Workspace facts (JSON):\n${JSON.stringify(facts)}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(ai.timeoutMs),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw error;
    const failure = new Error('Could not reach the model provider.');
    failure.name = 'ModelNetworkError';
    throw failure;
  }

  if (!response.ok) {
    const failure = new Error('The model provider returned an error status.');
    failure.name = 'ModelHttpError';
    throw failure;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    const failure = new Error('The model provider returned an unreadable response.');
    failure.name = 'ModelResponseError';
    throw failure;
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    const failure = new Error('The model provider returned an empty response.');
    failure.name = 'ModelResponseError';
    throw failure;
  }

  return parseModelContent(content);
}

/**
 * Builds the workspace briefing. Without an AI key this is purely rule-based.
 * With one, the server calls the configured OpenAI-compatible endpoint using
 * the key from the environment and falls back to the rules on any failure.
 * Provider errors are reduced to a generic notice so nothing sensitive reaches
 * the browser.
 */
export async function generateInsight(config) {
  if (!config.ai.configured) {
    return buildRuleInsights();
  }

  const facts = buildInsightFacts();
  try {
    const raw = await requestAiInsight(config.ai, facts);
    const normalized = normalizeAiInsights(raw);
    if (!normalized) {
      const failure = new Error('The model reply did not match the briefing schema.');
      failure.name = 'ModelResponseValidationError';
      throw failure;
    }
    return {
      source: 'ai',
      generatedAt: new Date().toISOString(),
      asOf: facts.asOf,
      ...normalized,
    };
  } catch (error) {
    console.warn(
      `[insights] AI summary unavailable (${error?.name ?? 'Error'}); using rule-based briefing.`,
    );
    return { ...buildRuleInsights(), notice: AI_FALLBACK_NOTICE };
  }
}
