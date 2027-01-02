import { createBarChart, createDonutChart } from '../charts.js';
import {
  analyticsSummary,
  deviceBreakdown,
  funnelSteps,
  geography,
  topPages,
  weeklySessions,
} from '../data.js';
import { createIcon } from '../icons.js';
import { createDataTable } from '../table.js';
import { createPageIntro } from '../ui.js';
import {
  downloadCSV,
  formatCompactNumber,
  formatDuration,
  formatNumber,
  formatPercent,
  h,
  showToast,
} from '../utils.js';

const FUNNEL_COLORS = [1, 3, 2, 4, 5];

/* --------------------------------------------------------------------------
   Summary tiles
   -------------------------------------------------------------------------- */

function createSummaryCard(item) {
  const tone = item.direction === 'flat' ? 'flat' : item.positive ? 'up' : 'down';
  const displayValue =
    typeof item.value === 'number' ? formatNumber(item.value) : String(item.value);

  return h(
    'article',
    { class: 'panel analytics-kpi', dataset: { tone: item.tone, metric: item.id } },
    h(
      'div',
      { class: 'analytics-kpi__head' },
      h('span', { class: 'analytics-kpi__icon', 'aria-hidden': 'true' }, createIcon(item.icon, 'icon')),
      h('span', { class: 'analytics-kpi__label' }, item.label),
    ),
    h('p', { class: 'analytics-kpi__value' }, displayValue),
    h(
      'div',
      { class: 'analytics-kpi__foot' },
      h(
        'span',
        { class: `delta delta--${tone}` },
        item.direction === 'flat'
          ? null
          : createIcon(item.direction === 'up' ? 'arrow-up-right' : 'arrow-down-right', 'icon'),
        item.changeLabel,
      ),
      h('span', { class: 'analytics-kpi__note' }, item.note),
    ),
  );
}

function exportAnalyticsSummary() {
  const filename = downloadCSV(
    'nexus-analytics-summary.csv',
    [
      { label: 'Metric', key: 'label' },
      { label: 'Value', value: (row) => row.value },
      { label: 'Change', key: 'changeLabel' },
      { label: 'Note', key: 'note' },
    ],
    analyticsSummary,
  );
  showToast(`Analytics summary exported as ${filename}`);
}

/* --------------------------------------------------------------------------
   Weekly sessions
   -------------------------------------------------------------------------- */

function createSessionsCard() {
  const chartEl = h('div', { class: 'analytics-sessions__chart' });
  const peak = weeklySessions.reduce((best, week) => (week.value > best.value ? week : best), weeklySessions[0]);
  const average = Math.round(
    weeklySessions.reduce((sum, week) => sum + week.value, 0) / weeklySessions.length,
  );
  const total = weeklySessions.reduce((sum, week) => sum + week.value, 0);

  const card = h(
    'article',
    {
      class: 'panel dash-card analytics-card analytics-sessions',
      id: 'weekly-sessions',
      'data-section': 'sessions',
      'aria-labelledby': 'analytics-sessions-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'analytics-sessions-title' }, 'Weekly sessions'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'How many sessions the site attracted in each of the last 12 weeks.',
        ),
      ),
    ),
    chartEl,
    h(
      'div',
      { class: 'dash-card__foot' },
      h(
        'span',
        { class: 'dash-card__note' },
        `Peak week: ${peak.fullLabel.replace('Week of ', '')} · ${formatNumber(peak.value)} sessions`,
      ),
      h(
        'span',
        { class: 'dash-card__note' },
        `${formatNumber(total)} total · ${formatNumber(average)} weekly average`,
      ),
    ),
  );

  const chart = createBarChart(chartEl, {
    data: weeklySessions.map((week) => ({
      label: week.label,
      fullLabel: week.fullLabel,
      value: week.value,
    })),
    seriesName: 'Sessions',
    valueFormatter: (value) => formatNumber(value),
    axisFormatter: (value) => formatCompactNumber(value),
  });

  return { element: card, destroy: () => chart.destroy() };
}

/* --------------------------------------------------------------------------
   Device breakdown
   -------------------------------------------------------------------------- */

function createDevicesCard() {
  const chartEl = h('div', { class: 'analytics-devices__chart' });
  const desktop = deviceBreakdown.find((device) => device.id === 'desktop');
  const mobile = deviceBreakdown.find((device) => device.id === 'mobile');

  const card = h(
    'article',
    {
      class: 'panel dash-card analytics-card analytics-devices',
      id: 'device-breakdown',
      'data-section': 'devices',
      'aria-labelledby': 'analytics-devices-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'analytics-devices-title' }, 'Device breakdown'),
        h('p', { class: 'dash-card__subtitle' }, 'Share of sessions by device, last 30 days.'),
      ),
    ),
    chartEl,
    h(
      'div',
      { class: 'dash-card__foot' },
      h(
        'span',
        { class: 'dash-card__note' },
        `Desktop ${formatPercent(desktop.share, 0)} · Mobile ${formatPercent(mobile.share, 0)}`,
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/reports?report=devices' },
        'Device report',
        createIcon('arrow-right', 'icon'),
      ),
    ),
  );

  createDonutChart(chartEl, {
    items: deviceBreakdown.map((device) => ({
      id: device.id,
      label: device.label,
      value: device.sessions,
      share: device.share,
      color: device.color,
    })),
    centerLabel: 'Sessions',
    centerFormatter: (value) => formatCompactNumber(value),
    valueFormatter: (value) => formatNumber(value),
    metaFormatter: (item) => `${formatNumber(item.value)} sessions`,
    ariaLabel: 'Sessions by device',
  });

  return { element: card };
}

/* --------------------------------------------------------------------------
   Conversion funnel
   -------------------------------------------------------------------------- */

function createFunnelCard() {
  const total = funnelSteps[0].value;
  const paid = funnelSteps.at(-1);
  const paidShare = (paid.value / total) * 100;

  const steps = funnelSteps.map((step, index) => {
    const previous = index > 0 ? funnelSteps[index - 1] : null;
    const shareOfVisitors = (step.value / total) * 100;
    const stepConversion = previous ? (step.value / previous.value) * 100 : null;
    const digits = shareOfVisitors < 10 ? 2 : 1;

    const fill = h('span', {
      class: 'funnel__fill',
      dataset: { color: String(FUNNEL_COLORS[index] ?? 1) },
    });
    fill.style.width = `${Math.max(shareOfVisitors, 1.5)}%`;

    return h(
      'li',
      { class: 'funnel__step', dataset: { step: step.id } },
      h(
        'div',
        { class: 'funnel__head' },
        h('span', { class: 'funnel__index', 'aria-hidden': 'true' }, String(index + 1)),
        h('span', { class: 'funnel__name' }, step.label),
        h('span', { class: 'funnel__value tabular-nums' }, formatNumber(step.value)),
      ),
      h('div', { class: 'funnel__track', 'aria-hidden': 'true' }, fill),
      h(
        'div',
        { class: 'funnel__meta' },
        h('span', null, `${formatPercent(shareOfVisitors, digits)} of visitors`),
        h(
          'span',
          { class: 'funnel__drop' },
          stepConversion === null ? 'Entry point' : `${formatPercent(stepConversion)} of previous step`,
        ),
      ),
    );
  });

  return h(
    'article',
    {
      class: 'panel dash-card analytics-card analytics-funnel',
      id: 'conversion-funnel',
      'data-section': 'funnel',
      'aria-labelledby': 'analytics-funnel-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'analytics-funnel-title' }, 'Conversion funnel'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'How visitors move from a first visit to a paid plan, last 30 days.',
        ),
      ),
    ),
    h('ol', { class: 'funnel' }, ...steps),
    h(
      'div',
      { class: 'dash-card__foot' },
      h(
        'span',
        { class: 'dash-card__note' },
        `Visitor → paid conversion ${formatPercent(paidShare, 2)} · ${formatNumber(paid.value)} new customers`,
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/reports?report=funnel' },
        'Funnel report',
        createIcon('arrow-right', 'icon'),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Geography
   -------------------------------------------------------------------------- */

function createGeographyCard() {
  const top = Math.max(...geography.map((entry) => entry.sessions));

  const rows = geography.map((entry, index) => {
    const fill = h('span', { class: 'geo-row__fill' });
    fill.style.width = `${Math.max((entry.sessions / top) * 100, 2)}%`;

    return h(
      'li',
      { class: 'geo-row' },
      h(
        'div',
        { class: 'geo-row__head' },
        h('span', { class: 'geo-row__rank tabular-nums', 'aria-hidden': 'true' }, String(index + 1)),
        h('span', { class: 'geo-row__name' }, entry.country),
        h('span', { class: 'geo-row__sessions tabular-nums' }, formatNumber(entry.sessions)),
        h('span', { class: 'geo-row__share tabular-nums' }, formatPercent(entry.share)),
      ),
      h('div', { class: 'geo-row__track', 'aria-hidden': 'true' }, fill),
    );
  });

  return h(
    'article',
    {
      class: 'panel dash-card analytics-card analytics-geography',
      id: 'geography',
      'data-section': 'geography',
      'aria-labelledby': 'analytics-geography-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'analytics-geography-title' }, 'Geography'),
        h('p', { class: 'dash-card__subtitle' }, 'Where your sessions come from, last 30 days.'),
      ),
    ),
    h('ul', { class: 'geo-list' }, ...rows),
    h(
      'div',
      { class: 'dash-card__foot' },
      h(
        'span',
        { class: 'dash-card__note' },
        `${geography.length} markets · ${formatPercent(geography[0].share)} from ${geography[0].country}`,
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/reports?report=geography' },
        'Geography report',
        createIcon('arrow-right', 'icon'),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Top pages
   -------------------------------------------------------------------------- */

function createTopPagesCard() {
  const mount = h('div', { class: 'analytics-pages__table' });

  const table = createDataTable({
    id: 'top-pages',
    rows: topPages,
    caption: 'Top pages by views in the last 30 days',
    pageSize: 5,
    pageSizeOptions: [5, 10],
    searchPlaceholder: 'Search pages…',
    searchKeys: ['title', 'path'],
    labels: { one: 'page', other: 'pages' },
    initialSort: { key: 'views', direction: 'desc' },
    columns: [
      {
        key: 'title',
        label: 'Page',
        sortable: true,
        render: (row) =>
          h(
            'div',
            { class: 'cell-entity' },
            h(
              'div',
              { class: 'cell-entity__text' },
              h('span', { class: 'cell-entity__title' }, row.title),
              h('span', { class: 'cell-entity__sub cell-id' }, row.path),
            ),
          ),
      },
      {
        key: 'views',
        label: 'Views',
        align: 'right',
        sortable: true,
        initialDirection: 'desc',
        render: (row) => h('span', { class: 'tabular-nums' }, formatNumber(row.views)),
      },
      {
        key: 'visitors',
        label: 'Unique visitors',
        align: 'right',
        sortable: true,
        render: (row) => h('span', { class: 'tabular-nums' }, formatNumber(row.visitors)),
      },
      {
        key: 'avgTime',
        label: 'Avg. time',
        align: 'right',
        sortable: true,
        render: (row) => h('span', { class: 'tabular-nums' }, formatDuration(row.avgTime)),
      },
      {
        key: 'bounceRate',
        label: 'Bounce rate',
        align: 'right',
        sortable: true,
        render: (row) => h('span', { class: 'tabular-nums' }, formatPercent(row.bounceRate)),
      },
    ],
    empty: {
      icon: 'search',
      title: 'No pages match your search',
      message: 'Try a page name such as Pricing or a path like /docs.',
    },
  });

  mount.append(table.element);

  const card = h(
    'article',
    {
      class: 'panel dash-card analytics-card analytics-pages analytics-grid__wide',
      id: 'top-pages',
      'data-section': 'pages',
      'aria-labelledby': 'analytics-pages-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'analytics-pages-title' }, 'Top pages'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'The marketing pages that attract the most views, with engagement quality for each.',
        ),
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/reports?report=pages' },
        'Top pages report',
        createIcon('arrow-right', 'icon'),
      ),
    ),
    mount,
  );

  return { element: card, destroy: () => table.destroy() };
}

/* --------------------------------------------------------------------------
   Page
   -------------------------------------------------------------------------- */

export function renderAnalytics({ root }) {
  const exportButton = h(
    'button',
    { type: 'button', class: 'btn btn--secondary', onclick: exportAnalyticsSummary },
    createIcon('download', 'icon'),
    'Export analytics',
  );

  const summary = h(
    'section',
    { class: 'analytics-kpi-grid', 'aria-label': 'Traffic and engagement summary for the last 30 days' },
    ...analyticsSummary.map(createSummaryCard),
  );

  const sessions = createSessionsCard();
  const devices = createDevicesCard();
  const funnel = createFunnelCard();
  const geographyCard = createGeographyCard();
  const pages = createTopPagesCard();

  const grid = h(
    'div',
    { class: 'analytics-grid' },
    sessions.element,
    devices.element,
    funnel,
    geographyCard,
    pages.element,
  );

  root.append(
    createPageIntro({
      description:
        'Understand how visitors discover Sanjit & Prasansa, which devices they use and where they convert, all from the last 30 days of traffic.',
      actions: [exportButton],
    }),
    summary,
    grid,
  );

  return () => {
    sessions.destroy();
    pages.destroy();
  };
}
