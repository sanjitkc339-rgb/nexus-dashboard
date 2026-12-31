import {
  clamp,
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatNumber,
  formatSignedPercent,
  h,
  isReducedMotion,
} from './utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let gradientCounter = 0;

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function svgEl(tag, attributes = {}, text) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined) element.setAttribute(key, String(value));
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

function round(value) {
  return Math.round(value * 100) / 100;
}

/** Rounds a step up to a readable 1 / 1.25 / 1.5 / 2 / ... value. */
function niceStep(rough) {
  if (!(rough > 0)) return 1;
  const exponent = Math.floor(Math.log10(rough));
  const fraction = rough / 10 ** exponent;
  const multipliers = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const pick = multipliers.find((candidate) => fraction <= candidate + 1e-9) ?? 10;
  return pick * 10 ** exponent;
}

function smoothLinePath(points, minY, maxY, tension = 0.85) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${round(points[0].x)} ${round(points[0].y)}`;

  let path = `M ${round(points[0].x)} ${round(points[0].y)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;

    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const cp1y = clamp(p1.y + ((p2.y - p0.y) / 6) * tension, minY, maxY);
    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const cp2y = clamp(p2.y - ((p3.y - p1.y) / 6) * tension, minY, maxY);

    path += ` C ${round(cp1x)} ${round(cp1y)}, ${round(cp2x)} ${round(cp2y)}, ${round(p2.x)} ${round(p2.y)}`;
  }
  return path;
}

function pickLabelIndices(count, maxLabels) {
  const labelCount = Math.max(1, Math.min(count, maxLabels));
  if (labelCount === 1) return [0];
  const indices = new Set();
  for (let step = 0; step < labelCount; step += 1) {
    indices.add(Math.round((step * (count - 1)) / (labelCount - 1)));
  }
  return [...indices].sort((a, b) => a - b);
}

function fadeIn(element, keyframes, options) {
  if (!element || isReducedMotion()) return;
  element.animate(keyframes, options);
}

function drawLineIn(path) {
  if (!path || isReducedMotion() || typeof path.getTotalLength !== 'function') return;
  const length = path.getTotalLength();
  if (!length) return;
  path.style.strokeDasharray = `${length} ${length}`;
  path.style.strokeDashoffset = `${length}`;
  const animation = path.animate(
    [{ strokeDashoffset: `${length}px` }, { strokeDashoffset: '0px' }],
    { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
  animation.onfinish = () => {
    path.style.strokeDasharray = '';
    path.style.strokeDashoffset = '';
  };
  animation.oncancel = () => {
    path.style.strokeDasharray = '';
    path.style.strokeDashoffset = '';
  };
}

function tooltipRow(color, name, value) {
  return h(
    'div',
    { class: 'chart-tooltip__row' },
    h('span', { class: 'chart-tooltip__dot', dataset: { color: String(color) } }),
    h('span', { class: 'chart-tooltip__name' }, name),
    h('span', { class: 'chart-tooltip__value tabular-nums' }, value),
  );
}

function positionTooltip(container, tooltip, left, top) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const tipWidth = tooltip.offsetWidth;
  const tipHeight = tooltip.offsetHeight;
  const x = clamp(left, 8, Math.max(8, width - tipWidth - 8));
  const y = clamp(top, 6, Math.max(6, height - tipHeight - 6));
  tooltip.style.left = `${Math.round(x)}px`;
  tooltip.style.top = `${Math.round(y)}px`;
}

/* --------------------------------------------------------------------------
   Sparkline (decorative mini trend for metric cards)
   -------------------------------------------------------------------------- */

export function createSparkline(values, { tone = 'accent' } = {}) {
  const width = 120;
  const height = 40;
  const padX = 4;
  const padY = 7;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => ({
    x: padX + (index / Math.max(values.length - 1, 1)) * (width - padX * 2),
    y: padY + (1 - (value - min) / span) * (height - padY * 2 - 2) + 1,
  }));

  const gradientId = `spark-gradient-${(gradientCounter += 1)}`;
  const line = smoothLinePath(points, 0, height, 0.8);
  const area = `${line} L ${round(points.at(-1).x)} ${height} L ${round(points[0].x)} ${height} Z`;

  const gradient = svgEl('linearGradient', {
    id: gradientId,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
  });
  gradient.append(
    svgEl('stop', { offset: '0%', class: 'sparkline__stop-top' }),
    svgEl('stop', { offset: '100%', class: 'sparkline__stop-bottom' }),
  );

  const svg = svgEl('svg', {
    class: 'sparkline',
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    focusable: 'false',
    'data-tone': tone,
  });
  svg.append(
    svgEl('defs', {}, gradient),
    svgEl('path', { class: 'sparkline__area', d: area, fill: `url(#${gradientId})` }),
    svgEl('path', { class: 'sparkline__line', d: line }),
    svgEl('circle', {
      class: 'sparkline__dot',
      cx: round(points.at(-1).x),
      cy: round(points.at(-1).y),
      r: 2.8,
    }),
  );

  const linePath = svg.querySelector('.sparkline__line');
  window.requestAnimationFrame(() => {
    if (svg.isConnected) drawLineIn(linePath);
  });

  return svg;
}

/* --------------------------------------------------------------------------
   Area chart (line + optional comparison series)
   -------------------------------------------------------------------------- */

function normalizeAreaData(config) {
  return {
    labels: config.labels ?? [],
    fullLabels: config.fullLabels ?? config.labels ?? [],
    values: config.values ?? [],
    previous: config.previous ?? [],
    showPrevious: config.showPrevious ?? Boolean(config.previous?.length),
    seriesName: config.seriesName ?? 'Revenue',
    compareName: config.compareName ?? 'Previous period',
    valueFormatter: config.valueFormatter ?? ((value) => formatCurrency(value)),
    axisFormatter: config.axisFormatter ?? formatCompactCurrency,
  };
}

export function createAreaChart(container, config) {
  const state = {
    data: normalizeAreaData(config),
    width: 0,
    height: 0,
    activeIndex: -1,
    geometry: null,
    frame: null,
    hasDrawn: false,
    svg: null,
    dotPrimary: null,
    dotCompare: null,
    crosshair: null,
  };

  container.classList.add('chart', 'area-chart');
  container.tabIndex = 0;
  container.setAttribute('role', 'img');

  const stage = h('div', { class: 'chart__stage' });
  const tooltip = h('div', { class: 'chart-tooltip', 'aria-hidden': 'true' });
  container.append(stage, tooltip);

  const setActive = (index) => {
    const data = state.data;
    const count = data.values.length;
    const next = index === null || index < 0 || index >= count ? -1 : index;
    state.activeIndex = next;

    const { dotPrimary, dotCompare, crosshair, geometry } = state;
    if (!geometry || !state.svg) return;

    if (next === -1) {
      crosshair?.setAttribute('visibility', 'hidden');
      dotPrimary?.setAttribute('visibility', 'hidden');
      dotCompare?.setAttribute('visibility', 'hidden');
      tooltip.classList.remove('is-visible');
      return;
    }

    const x = geometry.xAt(next);
    crosshair?.setAttribute('x1', round(x));
    crosshair?.setAttribute('x2', round(x));
    crosshair?.setAttribute('visibility', 'visible');

    dotPrimary?.setAttribute('cx', round(x));
    dotPrimary?.setAttribute('cy', round(geometry.yAt(data.values[next])));
    dotPrimary?.setAttribute('visibility', 'visible');

    const hasCompare = data.showPrevious && data.previous.length === count;
    if (dotCompare) {
      if (hasCompare) {
        dotCompare.setAttribute('cx', round(x));
        dotCompare.setAttribute('cy', round(geometry.yAt(data.previous[next])));
        dotCompare.setAttribute('visibility', 'visible');
      } else {
        dotCompare.setAttribute('visibility', 'hidden');
      }
    }

    const rows = [
      h('p', { class: 'chart-tooltip__title' }, data.fullLabels[next] ?? data.labels[next] ?? ''),
      tooltipRow(1, data.seriesName, data.valueFormatter(data.values[next])),
    ];

    if (hasCompare) {
      const previousValue = data.previous[next];
      rows.push(tooltipRow('muted', data.compareName, data.valueFormatter(previousValue)));
      if (previousValue > 0) {
        const delta = ((data.values[next] - previousValue) / previousValue) * 100;
        rows.push(
          h(
            'p',
            {
              class: `chart-tooltip__delta ${delta >= 0 ? 'is-up' : 'is-down'}`,
            },
            `${delta >= 0 ? '▲' : '▼'} ${formatSignedPercent(delta)} vs. previous`,
          ),
        );
      }
    }

    tooltip.replaceChildren(...rows);
    tooltip.classList.add('is-visible');
    positionTooltip(container, tooltip, x + 16, 6);
  };

  function draw({ animate = false } = {}) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width < 40 || height < 40) return;

    state.width = width;
    state.height = height;

    const data = state.data;
    const count = data.values.length;
    if (count === 0) return;

    const compact = width < 540;
    const padding = {
      top: 16,
      right: compact ? 12 : 18,
      bottom: 28,
      left: compact ? 46 : 58,
    };
    const innerWidth = width - padding.left - padding.right;
    const innerHeight = height - padding.top - padding.bottom;
    const baseY = padding.top + innerHeight;

    const hasCompare = data.showPrevious && data.previous.length === count;
    const peak = Math.max(...data.values, ...(hasCompare ? data.previous : []), 1);
    const tickCount = 4;
    const step = niceStep(peak / tickCount);
    const yMax = step * tickCount;

    const xAt = (index) =>
      count === 1
        ? padding.left + innerWidth / 2
        : padding.left + (index / (count - 1)) * innerWidth;
    const yAt = (value) => padding.top + innerHeight - (clamp(value, 0, yMax) / yMax) * innerHeight;

    state.geometry = { xAt, yAt };

    const svg = svgEl('svg', {
      class: 'chart__svg',
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      'aria-hidden': 'true',
      focusable: 'false',
    });

    const gradientId = `area-gradient-${(gradientCounter += 1)}`;
    const gradient = svgEl('linearGradient', {
      id: gradientId,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
    });
    gradient.append(
      svgEl('stop', { offset: '0%', class: 'area-chart__stop-top' }),
      svgEl('stop', { offset: '100%', class: 'area-chart__stop-bottom' }),
    );
    svg.append(svgEl('defs', {}, gradient));

    // Horizontal grid + y-axis labels
    for (let tick = 0; tick <= tickCount; tick += 1) {
      const value = step * tick;
      const y = round(yAt(value));
      svg.append(
        svgEl('line', {
          class: `chart__grid-line${tick === 0 ? ' chart__grid-line--base' : ''}`,
          x1: padding.left,
          x2: width - padding.right,
          y1: y,
          y2: y,
        }),
      );
      svg.append(
        svgEl(
          'text',
          {
            class: 'chart__axis-label',
            x: padding.left - 10,
            y: round(y + 4),
            'text-anchor': 'end',
          },
          data.axisFormatter(value),
        ),
      );
    }

    // X-axis labels
    const maxLabels = compact ? 4 : Math.max(4, Math.floor(innerWidth / 76));
    const indices = pickLabelIndices(count, maxLabels);
    indices.forEach((index) => {
      const isFirst = index === 0;
      const isLast = index === count - 1;
      const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle';
      const x = isFirst ? xAt(0) - 2 : isLast ? xAt(count - 1) + 2 : xAt(index);
      svg.append(
        svgEl(
          'text',
          {
            class: 'chart__axis-label',
            x: round(x),
            y: height - 8,
            'text-anchor': anchor,
          },
          data.labels[index] ?? '',
        ),
      );
    });

    // Comparison series sits behind the primary series
    let comparePath = null;
    if (hasCompare) {
      const comparePoints = data.previous.map((value, index) => ({
        x: xAt(index),
        y: yAt(value),
      }));
      comparePath = svgEl('path', {
        class: 'area-chart__compare',
        d: smoothLinePath(comparePoints, padding.top, baseY),
      });
      svg.append(comparePath);
    }

    // Primary area + line
    const primaryPoints = data.values.map((value, index) => ({ x: xAt(index), y: yAt(value) }));
    const linePath = smoothLinePath(primaryPoints, padding.top, baseY);
    const areaPath = `${linePath} L ${round(primaryPoints.at(-1).x)} ${round(baseY)} L ${round(
      primaryPoints[0].x,
    )} ${round(baseY)} Z`;

    const areaEl = svgEl('path', {
      class: 'area-chart__area',
      d: areaPath,
      fill: `url(#${gradientId})`,
    });
    const lineEl = svgEl('path', { class: 'area-chart__line', d: linePath });
    svg.append(areaEl, lineEl);

    const crosshair = svgEl('line', {
      class: 'area-chart__crosshair',
      x1: 0,
      x2: 0,
      y1: padding.top,
      y2: baseY,
      visibility: 'hidden',
    });
    const dotCompare = svgEl('circle', {
      class: 'area-chart__dot area-chart__dot--compare',
      r: 3.5,
      cx: 0,
      cy: 0,
      visibility: 'hidden',
    });
    const dotPrimary = svgEl('circle', {
      class: 'area-chart__dot',
      r: 4.5,
      cx: 0,
      cy: 0,
      visibility: 'hidden',
    });
    svg.append(crosshair, dotCompare, dotPrimary);

    stage.replaceChildren(svg);
    state.svg = svg;
    state.crosshair = crosshair;
    state.dotPrimary = dotPrimary;
    state.dotCompare = dotCompare;
    state.activeIndex = -1;
    tooltip.classList.remove('is-visible');

    container.setAttribute(
      'aria-label',
      `${data.seriesName} chart from ${data.fullLabels[0] ?? ''} to ${
        data.fullLabels[count - 1] ?? ''
      }. Peak ${data.valueFormatter(Math.max(...data.values))}. Use left and right arrow keys to inspect each point.`,
    );

    if (animate && !isReducedMotion()) {
      fadeIn(areaEl, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 520,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
      fadeIn(comparePath, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 420,
        easing: 'ease-out',
        delay: 120,
        fill: 'backwards',
      });
      drawLineIn(lineEl);
    }
    state.hasDrawn = true;
  }

  const handlePointerMove = (event) => {
    if (!state.geometry) return;
    const rect = container.getBoundingClientRect();
    const { xAt } = state.geometry;
    const relativeX = event.clientX - rect.left;
    const count = state.data.values.length;

    // Nearest data point to the pointer.
    let nearest = 0;
    let smallestDistance = Infinity;
    for (let index = 0; index < count; index += 1) {
      const distance = Math.abs(xAt(index) - relativeX);
      if (distance < smallestDistance) {
        smallestDistance = distance;
        nearest = index;
      }
    }
    setActive(nearest);
  };

  const handlePointerLeave = () => setActive(-1);

  const handleKeyDown = (event) => {
    const count = state.data.values.length;
    if (count === 0) return;
    let next = state.activeIndex;

    if (event.key === 'ArrowRight') next = state.activeIndex < 0 ? 0 : Math.min(state.activeIndex + 1, count - 1);
    else if (event.key === 'ArrowLeft') next = state.activeIndex < 0 ? count - 1 : Math.max(state.activeIndex - 1, 0);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key === 'Escape') {
      setActive(-1);
      return;
    } else return;

    event.preventDefault();
    setActive(next);
  };

  container.addEventListener('pointermove', handlePointerMove);
  container.addEventListener('pointerleave', handlePointerLeave);
  container.addEventListener('keydown', handleKeyDown);
  container.addEventListener('blur', () => setActive(-1));

  const observer = new ResizeObserver(() => {
    window.cancelAnimationFrame(state.frame);
    state.frame = window.requestAnimationFrame(() => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (Math.abs(width - state.width) < 1 && Math.abs(height - state.height) < 1) return;
      draw({ animate: !state.hasDrawn });
    });
  });
  observer.observe(container);

  draw({ animate: !state.hasDrawn });

  return {
    update(nextConfig) {
      state.data = normalizeAreaData(nextConfig);
      draw({ animate: true });
    },
    destroy() {
      observer.disconnect();
      window.cancelAnimationFrame(state.frame);
      state.svg = null;
    },
  };
}

/* --------------------------------------------------------------------------
   Bar chart
   -------------------------------------------------------------------------- */

export function createBarChart(container, config) {
  const state = {
    data: config.data ?? [],
    valueFormatter: config.valueFormatter ?? formatNumber,
    axisFormatter: config.axisFormatter ?? formatCompactNumber,
    seriesName: config.seriesName ?? 'Value',
    width: 0,
    height: 0,
    activeIndex: -1,
    geometry: null,
    bars: [],
    frame: null,
    hasDrawn: false,
  };

  container.classList.add('chart', 'bar-chart');
  container.tabIndex = 0;
  container.setAttribute('role', 'img');

  const stage = h('div', { class: 'chart__stage' });
  const tooltip = h('div', { class: 'chart-tooltip', 'aria-hidden': 'true' });
  container.append(stage, tooltip);

  const setActive = (index) => {
    const count = state.data.length;
    const next = index === null || index < 0 || index >= count ? -1 : index;
    state.activeIndex = next;

    state.bars.forEach((bar, barIndex) => {
      bar.classList.toggle('is-active', barIndex === next);
      bar.classList.toggle('is-dimmed', next !== -1 && barIndex !== next);
    });

    if (next === -1 || !state.geometry) {
      tooltip.classList.remove('is-visible');
      return;
    }

    const item = state.data[next];
    const { xAt, yAt, barWidth } = state.geometry;
    tooltip.replaceChildren(
      h('p', { class: 'chart-tooltip__title' }, item.fullLabel ?? item.label ?? ''),
      tooltipRow(1, state.seriesName, state.valueFormatter(item.value)),
    );
    tooltip.classList.add('is-visible');

    const centerX = xAt(next);
    const barTop = yAt(item.value);
    const tipWidth = tooltip.offsetWidth;
    const tipHeight = tooltip.offsetHeight;
    const placeBeside = barWidth < 20;
    const left = placeBeside
      ? centerX + barWidth / 2 + 10
      : centerX - tipWidth / 2;
    positionTooltip(container, tooltip, left, barTop - tipHeight - 10);
  };

  function draw({ animate = false } = {}) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width < 40 || height < 40) return;

    const data = state.data;
    const count = data.length;
    if (count === 0) return;

    state.width = width;
    state.height = height;

    const compact = width < 480;
    const padding = {
      top: 16,
      right: compact ? 12 : 16,
      bottom: 28,
      left: compact ? 46 : 56,
    };
    const innerWidth = width - padding.left - padding.right;
    const innerHeight = height - padding.top - padding.bottom;
    const baseY = padding.top + innerHeight;

    const peak = Math.max(...data.map((item) => item.value), 1);
    const tickCount = 4;
    const step = niceStep(peak / tickCount);
    const yMax = step * tickCount;

    const band = innerWidth / count;
    const barWidth = clamp(band * 0.56, 6, 34);
    const xAt = (index) => padding.left + band * (index + 0.5);
    const yAt = (value) => padding.top + innerHeight - (clamp(value, 0, yMax) / yMax) * innerHeight;
    state.geometry = { xAt, yAt, barWidth };

    const svg = svgEl('svg', {
      class: 'chart__svg',
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      'aria-hidden': 'true',
      focusable: 'false',
    });

    for (let tick = 0; tick <= tickCount; tick += 1) {
      const y = round(yAt(step * tick));
      svg.append(
        svgEl('line', {
          class: `chart__grid-line${tick === 0 ? ' chart__grid-line--base' : ''}`,
          x1: padding.left,
          x2: width - padding.right,
          y1: y,
          y2: y,
        }),
      );
      svg.append(
        svgEl(
          'text',
          {
            class: 'chart__axis-label',
            x: padding.left - 10,
            y: round(y + 4),
            'text-anchor': 'end',
          },
          state.axisFormatter(step * tick),
        ),
      );
    }

    // Thin x-axis labels so they never collide: estimate each label's width
    // (11px Inter ≈ 6.4px per character), then always try to include the final bar.
    const estimateLabelWidth = (item) => String(item.label ?? '').length * 6.4;
    const widestLabel = Math.max(...data.map(estimateLabelWidth), 0);
    const labelEvery = Math.max(1, Math.ceil((widestLabel + 6) / band));
    let lastLabel = null;
    data.forEach((item, index) => {
      const isLast = index === count - 1;
      const isRegular = index % labelEvery === 0;
      if (!isRegular && !isLast) return;

      const labelWidth = estimateLabelWidth(item);
      const center = xAt(index);
      if (isLast && !isRegular && lastLabel) {
        const needed = lastLabel.width / 2 + labelWidth / 2 + 10;
        if (center - lastLabel.center < needed) return;
      }

      // Keep labels centred under their bars, but never past the plot edges.
      const x = clamp(center, padding.left + labelWidth / 2, width - padding.right - labelWidth / 2);
      svg.append(
        svgEl(
          'text',
          {
            class: 'chart__axis-label',
            x: round(x),
            y: height - 8,
            'text-anchor': 'middle',
          },
          item.label,
        ),
      );
      lastLabel = { center, width: labelWidth };
    });

    const bars = [];
    data.forEach((item, index) => {
      const y = yAt(item.value);
      const heightValue = Math.max(baseY - y, 2);
      const bar = svgEl('rect', {
        class: 'bar-chart__bar',
        x: round(xAt(index) - barWidth / 2),
        y: round(y),
        width: round(barWidth),
        height: round(heightValue),
        rx: Math.min(6, barWidth / 2),
        'data-index': index,
      });
      bars.push(bar);
      svg.append(bar);
    });

    stage.replaceChildren(svg);
    state.bars = bars;
    state.activeIndex = -1;
    tooltip.classList.remove('is-visible');

    container.setAttribute(
      'aria-label',
      `${state.seriesName} by week. ${data
        .map((item) => `${item.label}: ${state.valueFormatter(item.value)}`)
        .join('. ')}. Use left and right arrow keys to inspect each bar.`,
    );

    if (animate && !isReducedMotion()) {
      bars.forEach((bar, index) => {
        bar.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
          duration: 560,
          delay: index * 32,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        });
      });
    }
    state.hasDrawn = true;
  }

  const handlePointerMove = (event) => {
    if (!state.geometry) return;
    const rect = container.getBoundingClientRect();
    const { barWidth } = state.geometry;
    const paddingLeft = state.width < 480 ? 46 : 56;
    const paddingRight = state.width < 480 ? 12 : 16;
    const innerWidth = state.width - paddingLeft - paddingRight;
    const band = innerWidth / state.data.length;
    const index = Math.floor((event.clientX - rect.left - paddingLeft) / band);
    setActive(index >= 0 && index < state.data.length ? index : -1);
  };

  const handleKeyDown = (event) => {
    const count = state.data.length;
    if (count === 0) return;
    let next = state.activeIndex;
    if (event.key === 'ArrowRight') next = state.activeIndex < 0 ? 0 : Math.min(state.activeIndex + 1, count - 1);
    else if (event.key === 'ArrowLeft') next = state.activeIndex < 0 ? count - 1 : Math.max(state.activeIndex - 1, 0);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key === 'Escape') {
      setActive(-1);
      return;
    } else return;
    event.preventDefault();
    setActive(next);
  };

  container.addEventListener('pointermove', handlePointerMove);
  container.addEventListener('pointerleave', () => setActive(-1));
  container.addEventListener('keydown', handleKeyDown);
  container.addEventListener('blur', () => setActive(-1));

  const observer = new ResizeObserver(() => {
    window.cancelAnimationFrame(state.frame);
    state.frame = window.requestAnimationFrame(() => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (Math.abs(width - state.width) < 1 && Math.abs(height - state.height) < 1) return;
      draw({ animate: !state.hasDrawn });
    });
  });
  observer.observe(container);

  draw({ animate: !state.hasDrawn });

  return {
    update(data) {
      state.data = data;
      draw({ animate: true });
    },
    destroy() {
      observer.disconnect();
      window.cancelAnimationFrame(state.frame);
      state.bars = [];
    },
  };
}

/* --------------------------------------------------------------------------
   Donut chart with an interactive legend
   -------------------------------------------------------------------------- */

export function createDonutChart(container, config) {
  const state = {
    items: [],
    centerLabel: config.centerLabel ?? 'Total',
    centerFormatter: config.centerFormatter ?? formatCompactNumber,
    valueFormatter: config.valueFormatter ?? formatNumber,
    metaFormatter: config.metaFormatter ?? ((item) => formatNumber(item.value)),
    activeId: null,
  };

  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  container.classList.add('donut');
  const visual = h('div', { class: 'donut__visual' });
  const svg = svgEl('svg', {
    class: 'donut__svg',
    viewBox: '0 0 160 160',
    role: 'img',
  });
  const centerValue = h('span', { class: 'donut__value tabular-nums' });
  const centerText = h('span', { class: 'donut__label' });
  const center = h('div', { class: 'donut__center' }, centerValue, centerText);
  const legend = h('ul', { class: 'donut-legend' });
  visual.append(svg, center);
  container.replaceChildren(visual, legend);

  function updateCenter() {
    const active = state.items.find((item) => item.id === state.activeId);
    if (active) {
      centerValue.textContent = `${active.share}%`;
      centerText.textContent = active.label;
    } else {
      const total = state.items.reduce((sum, item) => sum + item.value, 0);
      centerValue.textContent = state.centerFormatter(total);
      centerText.textContent = state.centerLabel;
    }
  }

  function setActive(id) {
    state.activeId = id;
    const hasActive = Boolean(id);

    svg.querySelectorAll('.donut__seg').forEach((segment) => {
      const isActive = segment.dataset.id === id;
      segment.classList.toggle('is-active', isActive);
      segment.classList.toggle('is-dimmed', hasActive && !isActive);
    });

    legend.querySelectorAll('.donut-legend__item').forEach((button) => {
      const isActive = button.dataset.id === id;
      button.classList.toggle('is-active', isActive);
      button.classList.toggle('is-dimmed', hasActive && !isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    updateCenter();
  }

  function render(items) {
    state.items = items.map((item) => ({ ...item }));
    state.activeId = null;

    const total = state.items.reduce((sum, item) => sum + item.value, 0) || 1;
    state.items.forEach((item) => {
      if (typeof item.share !== 'number') {
        item.share = Number(((item.value / total) * 100).toFixed(1));
      }
    });

    const gap = state.items.length > 1 ? 2.5 : 0;
    svg.setAttribute(
      'aria-label',
      `${config.ariaLabel ?? 'Breakdown'}: ${state.items
        .map((item) => `${item.label} ${item.share}%`)
        .join(', ')}`,
    );
    svg.replaceChildren(svgEl('circle', { class: 'donut__track', cx: 80, cy: 80, r: radius }));

    let offset = 0;
    state.items.forEach((item) => {
      const segmentLength = (item.share / 100) * circumference;
      const visibleLength = Math.max(segmentLength - gap, 0.5);
      const circle = svgEl('circle', {
        class: 'donut__seg',
        cx: 80,
        cy: 80,
        r: radius,
        'data-id': item.id,
      });
      circle.dataset.color = String(item.color ?? 1);
      circle.setAttribute('stroke-dasharray', `${round(visibleLength)} ${round(circumference - visibleLength)}`);
      circle.setAttribute('stroke-dashoffset', `${round(-offset)}`);
      circle.setAttribute('transform', 'rotate(-90 80 80)');
      svg.append(circle);
      offset += segmentLength;
    });

    legend.replaceChildren(
      ...state.items.map((item) =>
        h(
          'li',
          { class: 'donut-legend__row' },
          h(
            'button',
            {
              type: 'button',
              class: 'donut-legend__item',
              dataset: { id: item.id, color: String(item.color ?? 1) },
              'aria-pressed': 'false',
              onpointerenter: () => setActive(item.id),
              onpointerleave: () => {
                if (document.activeElement?.dataset?.id !== item.id) setActive(null);
              },
              onfocus: () => setActive(item.id),
              onblur: () => setActive(null),
              onclick: () => setActive(state.activeId === item.id ? null : item.id),
            },
            h('span', { class: 'donut-legend__dot', 'aria-hidden': 'true' }),
            h(
              'span',
              { class: 'donut-legend__text' },
              h('span', { class: 'donut-legend__label' }, item.label),
              h('span', { class: 'donut-legend__meta' }, state.metaFormatter(item)),
            ),
            h('span', { class: 'donut-legend__share tabular-nums' }, `${item.share}%`),
          ),
        ),
      ),
    );

    updateCenter();
    fadeIn(svg, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 460,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }

  render(config.items ?? []);

  return {
    update(items) {
      render(items);
    },
  };
}
