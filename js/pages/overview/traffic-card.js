import { createDonutChart } from '../../charts.js';
import { TRAFFIC_TOTAL_SESSIONS, trafficSources } from '../../data.js';
import { createIcon } from '../../icons.js';
import { formatCompactNumber, formatNumber, h } from '../../utils.js';

export function createTrafficCard() {
  const chartEl = h('div', { class: 'traffic-card__chart' });

  const card = h(
    'article',
    {
      class: 'panel dash-card traffic-card',
      id: 'traffic',
      'data-section': 'traffic',
      'aria-labelledby': 'traffic-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'traffic-title' }, 'Traffic sources'),
        h('p', { class: 'dash-card__subtitle' }, 'Sessions by acquisition channel, last 30 days.'),
      ),
    ),
    chartEl,
    h(
      'div',
      { class: 'dash-card__foot' },
      h('p', { class: 'dash-card__note' }, `${formatNumber(TRAFFIC_TOTAL_SESSIONS)} sessions · 5 channels`),
      h(
        'a',
        { class: 'dash-card__link', href: '#/analytics' },
        'View analytics',
        createIcon('arrow-right', 'icon'),
      ),
    ),
  );

  createDonutChart(chartEl, {
    ariaLabel: 'Traffic sources by share of sessions',
    centerLabel: 'Sessions',
    centerFormatter: formatCompactNumber,
    valueFormatter: formatNumber,
    metaFormatter: (item) => `${formatNumber(item.value)} sessions`,
    items: trafficSources.map((source) => ({
      id: source.id,
      label: source.label,
      value: source.sessions,
      share: source.share,
      color: source.color,
    })),
  });

  return { element: card };
}
