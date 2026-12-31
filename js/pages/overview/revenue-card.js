import { createAreaChart } from '../../charts.js';
import { REVENUE_RANGE_KEYS, revenueRanges } from '../../data.js';
import { createDeltaPill } from '../../ui.js';
import {
  formatCompactCurrency,
  formatCurrency,
  formatSignedPercent,
  h,
  isReducedMotion,
} from '../../utils.js';

// Remembered for the session so returning to Overview keeps the chosen range.
let preferredRange = '30d';

export function createRevenueCard() {
  let currentKey = REVENUE_RANGE_KEYS.includes(preferredRange) ? preferredRange : '30d';
  let shownTotal = revenueRanges[currentKey].total;
  let valueFrame = null;

  const valueEl = h('p', { class: 'revenue-card__value tabular-nums' });
  const deltaHost = h('span', { class: 'revenue-card__delta' });
  const compareEl = h('span', { class: 'revenue-card__compare' });
  const rangeEl = h('p', { class: 'dash-card__note' });
  const statusEl = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const chartEl = h('div', { class: 'revenue-card__chart' });

  const rangeButtons = REVENUE_RANGE_KEYS.map((key) => {
    const range = revenueRanges[key];
    const button = h(
      'button',
      {
        type: 'button',
        class: 'segmented__btn',
        dataset: { range: key },
        'aria-pressed': String(key === currentKey),
        title: range.name,
        onclick: () => selectRange(key),
      },
      range.label,
    );
    return button;
  });

  const card = h(
    'article',
    {
      class: 'panel dash-card revenue-card',
      id: 'revenue',
      'data-section': 'revenue',
      'aria-labelledby': 'revenue-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'revenue-title' }, 'Revenue overview'),
        h('p', { class: 'dash-card__subtitle' }, 'Gross revenue across every plan and billing period.'),
      ),
      h('div', { class: 'segmented', role: 'group', 'aria-label': 'Revenue date range' }, ...rangeButtons),
    ),
    h(
      'div',
      { class: 'revenue-card__summary' },
      valueEl,
      h('p', { class: 'revenue-card__meta' }, deltaHost, compareEl),
    ),
    chartEl,
    statusEl,
    h(
      'div',
      { class: 'dash-card__foot' },
      h(
        'ul',
        { class: 'chart-legend', 'aria-label': 'Chart legend' },
        h(
          'li',
          { class: 'chart-legend__item' },
          h('span', { class: 'chart-legend__swatch chart-legend__swatch--line', 'aria-hidden': 'true' }),
          'Revenue',
        ),
        h(
          'li',
          { class: 'chart-legend__item' },
          h('span', { class: 'chart-legend__swatch chart-legend__swatch--dashed', 'aria-hidden': 'true' }),
          'Previous period',
        ),
      ),
      rangeEl,
    ),
  );

  const chart = createAreaChart(chartEl, {
    ...chartConfig(revenueRanges[currentKey]),
  });

  function chartConfig(range) {
    return {
      labels: range.labels,
      fullLabels: range.fullLabels,
      values: range.values,
      previous: range.previous,
      seriesName: 'Revenue',
      compareName: range.compareName,
      valueFormatter: (value) => formatCurrency(value),
      axisFormatter: formatCompactCurrency,
    };
  }

  function updateText(range) {
    deltaHost.replaceChildren(createDeltaPill(range.change));
    compareEl.textContent = `vs. ${range.compareName.toLowerCase()} (${formatCurrency(range.previousTotal)})`;
    rangeEl.textContent = `${range.name} · ${range.labels[0]} – ${range.labels.at(-1)}, 2026`;
    statusEl.textContent = `${range.name}: ${formatCurrency(range.total)}, ${
      range.change >= 0 ? 'up' : 'down'
    } ${formatSignedPercent(Math.abs(range.change))} versus ${range.compareName.toLowerCase()}.`;
  }

  function animateValue(to) {
    window.cancelAnimationFrame(valueFrame);
    const from = shownTotal;
    if (from === to || isReducedMotion()) {
      shownTotal = to;
      valueEl.textContent = formatCurrency(to);
      return;
    }

    const start = performance.now();
    const duration = 520;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const current = Math.round(from + (to - from) * eased);
      shownTotal = progress === 1 ? to : current;
      valueEl.textContent = formatCurrency(current);
      if (progress < 1) valueFrame = window.requestAnimationFrame(tick);
    };
    valueFrame = window.requestAnimationFrame(tick);
  }

  function selectRange(key) {
    if (key === currentKey || !revenueRanges[key]) return;
    currentKey = key;
    preferredRange = key;
    const range = revenueRanges[key];

    for (const button of rangeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.range === key));
    }
    updateText(range);
    animateValue(range.total);
    chart.update(chartConfig(range));
  }

  updateText(revenueRanges[currentKey]);
  valueEl.textContent = formatCurrency(shownTotal);

  return {
    element: card,
    destroy() {
      window.cancelAnimationFrame(valueFrame);
      chart.destroy();
    },
  };
}
