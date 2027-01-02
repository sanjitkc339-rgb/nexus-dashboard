import { createSparkline } from '../charts.js';
import { overviewMetrics } from '../data.js';
import { createIcon } from '../icons.js';
import { createDeltaPill, createPageIntro } from '../ui.js';
import {
  downloadCSV,
  formatCurrency,
  formatNumber,
  formatPercent,
  h,
  showToast,
} from '../utils.js';
import { createActivityCard } from './overview/activity-card.js';
import { createCustomersCard } from './overview/customers-card.js';
import { createInsightsCard } from './overview/insights-card.js';
import { createProjectsCard } from './overview/projects-card.js';
import { createRevenueCard } from './overview/revenue-card.js';
import { createTrafficCard } from './overview/traffic-card.js';
import { createTransactionsCard } from './overview/transactions-card.js';

const METRIC_FORMATTERS = {
  currency: (value) => formatCurrency(value),
  number: (value) => formatNumber(value),
  percent: (value) => formatPercent(value, 2),
};

function createMetricCard(metric) {
  const formatValue = METRIC_FORMATTERS[metric.format] ?? formatNumber;

  return h(
    'article',
    { class: 'panel metric-card', dataset: { tone: metric.tone, metric: metric.id } },
    h(
      'div',
      { class: 'metric-card__head' },
      h('h2', { class: 'metric-card__label' }, metric.label),
      h('span', { class: 'metric-card__icon' }, createIcon(metric.icon, 'icon')),
    ),
    h('p', { class: 'metric-card__value' }, formatValue(metric.value)),
    h(
      'div',
      { class: 'metric-card__foot' },
      h(
        'div',
        { class: 'metric-card__trend' },
        createDeltaPill(metric.change),
        h('span', { class: 'metric-card__period' }, metric.period),
      ),
      h(
        'span',
        { class: 'metric-card__spark', 'aria-hidden': 'true' },
        createSparkline(metric.sparkline, { tone: metric.tone }),
      ),
    ),
  );
}

function exportOverviewSnapshot() {
  const filename = downloadCSV(
    'nexus-overview-snapshot.csv',
    [
      { label: 'Metric', key: 'label' },
      { label: 'Current value', key: 'value' },
      { label: 'Change vs previous 30 days (%)', key: 'change' },
      { label: 'As of', value: () => '2026-12-29' },
    ],
    overviewMetrics,
  );
  showToast(`Snapshot exported as ${filename}`);
}

export function renderOverview({ root, query }) {
  const exportButton = h(
    'button',
    { type: 'button', class: 'btn btn--secondary', onclick: exportOverviewSnapshot },
    createIcon('download', 'icon'),
    'Export snapshot',
  );

  const metrics = h(
    'section',
    { class: 'metric-grid', 'aria-label': 'Key performance metrics for the last 30 days' },
    ...overviewMetrics.map(createMetricCard),
  );

  const insightsCard = createInsightsCard();
  const revenue = createRevenueCard();
  const traffic = createTrafficCard();
  const transactionsCard = createTransactionsCard({ initialQuery: query?.q ?? '' });
  const projectsCard = createProjectsCard();
  const activityCard = createActivityCard();
  const customersCard = createCustomersCard();

  const grid = h(
    'div',
    { class: 'overview-grid' },
    revenue.element,
    traffic.element,
    transactionsCard.element,
    projectsCard.element,
    activityCard.element,
    customersCard.element,
  );

  root.append(
    createPageIntro({
      description:
        'Track revenue, engagement and customer activity across Sanjit & Prasansa at a glance.',
      actions: [exportButton],
    }),
    metrics,
    insightsCard.element,
    grid,
  );

  return () => {
    insightsCard.destroy();
    revenue.destroy();
    transactionsCard.destroy();
  };
}
