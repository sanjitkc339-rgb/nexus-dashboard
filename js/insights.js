import {
  DATA_AS_OF,
  TRAFFIC_TOTAL_SESSIONS,
  WORKSPACE,
  customers,
  funnelSteps,
  overviewMetrics,
  projects,
  trafficSources,
} from './data.js';

/** Icons the AI is allowed to pick from (all exist in the sprite). */
export const INSIGHT_ICONS = [
  'trend-up',
  'trend-down',
  'target',
  'megaphone',
  'projects',
  'alert',
  'customers',
  'wallet',
  'sparkles',
  'shield',
  'coins',
  'activity',
  'layers',
  'check-circle',
];

export const INSIGHT_TONES = ['positive', 'neutral', 'warning', 'negative'];

const currencyCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCompactCurrency(value) {
  return currencyCompact.format(value);
}

function formatNumber(value) {
  return number.format(value);
}

function formatNumberCompact(value) {
  if (value >= 1_000_000) return `${Number((value / 1_000_000).toFixed(2))}M`;
  if (value >= 1_000) return `${Number((value / 1_000).toFixed(1))}K`;
  return String(value);
}

function dateOnly(value) {
  return value.toISOString().slice(0, 10);
}

function formatDue(value) {
  const [, month, day] = value.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function asPercentChange(value) {
  return `${value > 0 ? '+' : ''}${value}%`;
}

function directionWord(value, up, down) {
  return value >= 0 ? up : down;
}

/**
 * A compact, structured summary of the workspace data. It is the only thing
 * sent to the optional AI provider, and it also feeds the built-in rules.
 */
export function buildInsightFacts() {
  const metricsById = Object.fromEntries(
    overviewMetrics.map((metric) => [metric.id, { value: metric.value, change: metric.change }]),
  );
  const sessions =
    funnelSteps.find((step) => step.id === 'visited')?.value ??
    TRAFFIC_TOTAL_SESSIONS ??
    0;
  const paid = funnelSteps.find((step) => step.id === 'paid')?.value ?? metricsById.orders.value;
  const channels = [...trafficSources]
    .sort((a, b) => b.share - a.share)
    .map((source) => ({
      name: source.label,
      share: source.share,
      change: source.change,
      sessions: source.sessions,
    }));
  const atRisk = projects
    .filter((project) => project.status === 'at-risk')
    .map((project) => ({
      name: project.name,
      progress: project.progress,
      dueDate: project.dueDate,
      tasksDone: project.tasksDone,
      tasksTotal: project.tasksTotal,
    }));
  const nearlyDone =
    projects
      .filter((project) => project.status === 'active')
      .sort((a, b) => b.progress - a.progress)
      .map((project) => ({ name: project.name, progress: project.progress, dueDate: project.dueDate }))[0] ??
    null;
  const needsAttention = customers
    .filter(
      (customer) =>
        customer.status === 'Past due' || customer.status === 'Churned' || customer.health < 60,
    )
    .map((customer) => ({
      company: customer.company,
      status: customer.status,
      health: customer.health,
    }));
  const paying = customers.filter(
    (customer) => customer.status === 'Active' || customer.status === 'Past due',
  );
  const asOf = dateOnly(DATA_AS_OF);

  return {
    workspace: WORKSPACE.name,
    asOf,
    period: 'last 30 days compared with the previous 30 days',
    metrics: {
      revenue: metricsById.revenue,
      activeUsers: metricsById.users,
      conversionRate: metricsById.conversion,
      orders: metricsById.orders,
    },
    funnel: { sessions, paid },
    channels,
    projects: { total: projects.length, atRisk, nearlyDone },
    accounts: {
      total: customers.length,
      paying: paying.length,
      mrr: paying.reduce((total, customer) => total + customer.mrr, 0),
      needsAttention,
    },
  };
}

function buildHighlights(facts) {
  const { revenue, activeUsers, conversionRate, orders } = facts.metrics;
  const topChannel = facts.channels[0];
  const fastestChannel = [...facts.channels].sort((a, b) => b.change - a.change)[0];
  const atRisk = facts.projects.atRisk;
  const nearlyDone = facts.projects.nearlyDone;

  const revenueDetail =
    `Revenue ${directionWord(revenue.change, 'grew', 'fell')} ${Math.abs(revenue.change)}% to ` +
    `${formatCompactCurrency(revenue.value)} over the last 30 days, while active users ` +
    `${directionWord(activeUsers.change, 'grew', 'fell')} ${Math.abs(activeUsers.change)}%.`;

  const conversionDetail =
    `Orders ${directionWord(orders.change, 'rose', 'fell')} ${Math.abs(orders.change)}% to ` +
    `${formatNumber(orders.value)}, ${conversionRate.change < 0 ? 'but' : 'and'} conversion ` +
    `${directionWord(conversionRate.change, 'improved', 'slipped')} ${Math.abs(conversionRate.change)}% ` +
    `to ${conversionRate.value}%. ${formatNumber(facts.funnel.paid)} of ` +
    `${formatNumberCompact(facts.funnel.sessions)} sessions converted.`;

  let channelDetail = `${topChannel.name} brings in ${topChannel.share}% of sessions`;
  if (topChannel.change >= 0) channelDetail += ` and is up ${topChannel.change}%`;
  channelDetail += `. ${fastestChannel.name} is the fastest-growing channel at `;
  channelDetail += `${asPercentChange(fastestChannel.change)}`;
  channelDetail += '.';

  let deliveryDetail;
  if (atRisk.length === 0) {
    deliveryDetail = `No projects are flagged at risk right now across ${facts.projects.total} initiatives.`;
    if (nearlyDone) {
      deliveryDetail += ` ${nearlyDone.name} is furthest along at ${nearlyDone.progress}%.`;
    }
  } else {
    const lead = atRisk[0];
    deliveryDetail =
      atRisk.length === 1
        ? `${lead.name} is the only project at risk: ${lead.progress}% complete and due ${formatDue(lead.dueDate)}.`
        : `${atRisk.length} projects are at risk, including ${lead.name} (${lead.progress}% complete, due ${formatDue(lead.dueDate)}).`;
    if (nearlyDone) {
      deliveryDetail += ` ${nearlyDone.name} is nearly done at ${nearlyDone.progress}%.`;
    }
  }

  return [
    {
      id: 'revenue',
      title: 'Revenue momentum',
      detail: revenueDetail,
      tone: revenue.change >= 0 ? 'positive' : 'negative',
      icon: revenue.change >= 0 ? 'trend-up' : 'trend-down',
    },
    {
      id: 'conversion',
      title: conversionRate.change < 0 ? 'Conversion needs a look' : 'Conversion is improving',
      detail: conversionDetail,
      tone: conversionRate.change < 0 ? 'warning' : 'positive',
      icon: 'target',
    },
    {
      id: 'channels',
      title: 'Channel mix',
      detail: channelDetail,
      tone: 'neutral',
      icon: 'megaphone',
    },
    {
      id: 'delivery',
      title: 'Delivery watch',
      detail: deliveryDetail,
      tone: atRisk.length > 0 ? 'warning' : 'positive',
      icon: atRisk.length > 0 ? 'projects' : 'check-circle',
    },
  ];
}

/**
 * Deterministic briefing computed straight from the dataset. Used by the
 * backend when no AI key is configured (or the AI call fails) and by the
 * static frontend as its local fallback.
 */
export function buildRuleInsights({ generatedAt = new Date() } = {}) {
  const facts = buildInsightFacts();
  const { revenue, conversionRate, orders } = facts.metrics;
  const attention = facts.accounts.needsAttention;
  const atRisk = facts.projects.atRisk;
  const watchItems = [];
  if (conversionRate.change < 0) watchItems.push('conversion');
  if (atRisk.length > 0) watchItems.push('delivery');

  let headline;
  if (watchItems.length === 0) {
    headline = `Revenue is up ${Math.abs(revenue.change)}% and the core metrics are holding steady`;
  } else if (watchItems.length === 1) {
    headline = `Revenue is up ${Math.abs(revenue.change)}%, but ${watchItems[0]} needs attention`;
  } else {
    headline = `Revenue is up ${Math.abs(revenue.change)}%, but conversion and delivery need attention`;
  }

  const attentionText =
    attention.length > 0
      ? `${attention.length} of ${facts.accounts.total} accounts need attention`
      : `all ${facts.accounts.total} accounts are in good standing`;

  const summary =
    `${facts.workspace} ${directionWord(revenue.change, 'grew', 'saw')} revenue ` +
    `${Math.abs(revenue.change)}% to ${formatCompactCurrency(revenue.value)} over the last 30 days. ` +
    `Orders ${directionWord(orders.change, 'rose', 'fell')} ${Math.abs(orders.change)}%, while conversion ` +
    `${directionWord(conversionRate.change, 'improved', 'slipped')} to ${conversionRate.value}% and ` +
    `${attentionText}.`;

  return {
    source: 'rules',
    generatedAt: generatedAt.toISOString(),
    asOf: facts.asOf,
    headline,
    summary,
    highlights: buildHighlights(facts),
  };
}
