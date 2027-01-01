import { apiAvailable, fetchInsights } from '../../api.js';
import { createIcon } from '../../icons.js';
import { buildRuleInsights, INSIGHT_ICONS, INSIGHT_TONES } from '../../insights.js';
import { formatDate, h } from '../../utils.js';

const ALLOWED_ICONS = new Set(INSIGHT_ICONS);
const ALLOWED_TONES = new Set(INSIGHT_TONES);
const SERVER_FALLBACK_NOTICE =
  'The server briefing is unavailable right now, so this one was generated locally from workspace rules.';

function createHighlight(item, fallbackIcon) {
  const tone = ALLOWED_TONES.has(item?.tone) ? item.tone : 'neutral';
  const icon = ALLOWED_ICONS.has(item?.icon) ? item.icon : fallbackIcon;

  return h(
    'li',
    { class: 'insight-item', dataset: { tone } },
    h('span', { class: 'insight-item__icon', 'aria-hidden': 'true' }, createIcon(icon, 'icon')),
    h(
      'div',
      { class: 'insight-item__body' },
      h('h3', { class: 'insight-item__title' }, String(item?.title ?? '')),
      h('p', { class: 'insight-item__detail' }, String(item?.detail ?? '')),
    ),
  );
}

export function createInsightsCard() {
  let destroyed = false;
  let loading = false;
  let latest = null;

  const sourceIconHost = h('span', { class: 'insights-card__source-icon', 'aria-hidden': 'true' });
  const sourceText = h('span', null, 'Loading');
  const sourceBadge = h(
    'span',
    {
      class: 'insights-card__source',
      dataset: { source: 'loading' },
      title: 'Where this briefing comes from',
    },
    sourceIconHost,
    sourceText,
  );
  const refreshButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary btn--sm insights-card__refresh',
      onclick: () => load({ announce: true }),
    },
    createIcon('reset', 'icon'),
    'Refresh',
  );
  const body = h('div', { class: 'insights-card__body', 'aria-busy': 'false' });
  const meta = h('p', { class: 'dash-card__note insights-card__meta' }, 'Reading workspace data…');
  const liveRegion = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });

  function renderLoading() {
    sourceBadge.dataset.source = 'loading';
    sourceText.textContent = 'Loading';
    sourceIconHost.replaceChildren();
    meta.textContent = 'Reading workspace data…';
    body.replaceChildren(
      h(
        'div',
        { class: 'insights-card__loading' },
        h('span', { class: 'insights-card__spinner', 'aria-hidden': 'true' }),
        h('p', null, 'Building your briefing from the latest workspace data…'),
      ),
    );
  }

  function renderInsight(insight) {
    const isAi = insight.source === 'ai';
    const highlights = Array.isArray(insight.highlights) ? insight.highlights : [];

    sourceBadge.dataset.source = isAi ? 'ai' : 'rules';
    sourceIconHost.replaceChildren(createIcon(isAi ? 'sparkles' : 'layers', 'icon'));
    sourceText.textContent = isAi ? 'AI-generated' : 'Rule-based';
    meta.textContent = `Based on workspace data as of ${formatDate(insight.asOf, 'long')}`;

    const children = [
      h('p', { class: 'insights-card__headline' }, String(insight.headline ?? '')),
      h('p', { class: 'insights-card__summary' }, String(insight.summary ?? '')),
      h(
        'ul',
        { class: 'insights-grid' },
        ...highlights.map((item) => createHighlight(item, isAi ? 'sparkles' : 'layers')),
      ),
    ];

    if (typeof insight.notice === 'string' && insight.notice.trim()) {
      children.push(
        h(
          'p',
          { class: 'insights-card__notice' },
          createIcon('info', 'icon'),
          h('span', null, insight.notice),
        ),
      );
    }

    body.replaceChildren(...children);
  }

  async function load({ announce = false } = {}) {
    if (destroyed || loading) return;
    loading = true;
    refreshButton.disabled = true;
    refreshButton.classList.add('is-loading');
    body.setAttribute('aria-busy', 'true');
    if (!latest) renderLoading();

    let serverFailed = false;
    try {
      let insight = null;
      if (apiAvailable()) {
        try {
          insight = await fetchInsights();
        } catch {
          serverFailed = true;
        }
      }
      if (!insight) {
        insight = buildRuleInsights();
        if (serverFailed) insight = { ...insight, notice: SERVER_FALLBACK_NOTICE };
      }
      if (destroyed) return;
      latest = insight;
      renderInsight(insight);
      if (announce) {
        liveRegion.textContent = serverFailed
          ? 'Showing the rule-based briefing.'
          : 'Briefing refreshed.';
      }
    } finally {
      loading = false;
      if (!destroyed) {
        refreshButton.disabled = false;
        refreshButton.classList.remove('is-loading');
        body.setAttribute('aria-busy', 'false');
      }
    }
  }

  const card = h(
    'article',
    {
      class: 'panel dash-card insights-card',
      id: 'insights',
      'data-section': 'insights',
      'aria-labelledby': 'insights-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h(
          'p',
          { class: 'insights-card__eyebrow' },
          createIcon('sparkles', 'icon'),
          'Workspace insights',
        ),
        h('h2', { class: 'dash-card__title', id: 'insights-title' }, 'Your 30-day briefing'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'What the latest numbers say about growth, conversion, channels and delivery.',
        ),
      ),
      refreshButton,
    ),
    body,
    h('div', { class: 'dash-card__foot' }, meta, sourceBadge),
    liveRegion,
  );

  load();

  return {
    element: card,
    destroy() {
      destroyed = true;
    },
  };
}
