import { DATA_AS_OF } from '../data.js';
import { createIcon } from '../icons.js';
import { buildHash } from '../navigation.js';
import { REPORTS, formatReportCell, getReport, reportCSVValue } from '../reports-catalog.js';
import { createPageIntro, createStatusBadge } from '../ui.js';
import { downloadCSV, formatDate, h, showToast } from '../utils.js';

function exportReport(report, rows) {
  const filename = downloadCSV(
    `nexus-${report.id}-report.csv`,
    report.columns.map((column) => ({
      label: column.label,
      value: (row) => reportCSVValue(report, column, row),
    })),
    rows,
  );
  showToast(`Exported ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} to ${filename}`);
}

/* --------------------------------------------------------------------------
   Report picker
   -------------------------------------------------------------------------- */

function createReportsNav(activeId) {
  return h(
    'nav',
    { class: 'panel reports-nav', 'aria-label': 'Reports' },
    h(
      'div',
      { class: 'reports-nav__head' },
      h('span', { class: 'reports-nav__label' }, 'All reports'),
      h('span', { class: 'reports-nav__count' }, `${REPORTS.length} available`),
    ),
    h(
      'ul',
      { class: 'reports-nav__list' },
      ...REPORTS.map((report) =>
        h(
          'li',
          null,
          h(
            'a',
            {
              class: 'reports-nav__item',
              href: buildHash('reports', { report: report.id }),
              'aria-current': report.id === activeId ? 'page' : null,
              dataset: { report: report.id },
            },
            h('span', { class: 'reports-nav__icon', 'aria-hidden': 'true' }, createIcon(report.icon, 'icon')),
            h(
              'span',
              { class: 'reports-nav__text' },
              h('span', { class: 'reports-nav__title' }, report.title),
              h('span', { class: 'reports-nav__window' }, report.window),
            ),
          ),
        ),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Preview table
   -------------------------------------------------------------------------- */

function renderCell(column, row) {
  const value = row[column.key];
  if (column.key === 'status' && typeof value === 'string') {
    return createStatusBadge(value);
  }
  if (column.format === 'signedPercent' && typeof value === 'number') {
    const trend = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
    return h('span', { class: 'report-trend', dataset: { trend } }, formatReportCell(column, value));
  }
  return formatReportCell(column, value);
}

function createPreviewTable(report, rows) {
  return h(
    'div',
    {
      class: 'report-table__scroll',
      tabindex: '0',
      role: 'region',
      'aria-label': `${report.title} preview table, scrollable`,
    },
    h(
      'table',
      { class: 'report-table' },
      h('caption', { class: 'sr-only' }, `${report.title} — ${report.window}`),
      h(
        'thead',
        null,
        h(
          'tr',
          null,
          ...report.columns.map((column) =>
            h(
              'th',
              { scope: 'col', class: column.align === 'right' ? 'is-right' : null },
              column.label,
            ),
          ),
        ),
      ),
      h(
        'tbody',
        null,
        ...rows.map((row) =>
          h(
            'tr',
            null,
            ...report.columns.map((column) =>
              h(
                'td',
                { class: column.align === 'right' ? 'is-right' : null },
                renderCell(column, row),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Report view
   -------------------------------------------------------------------------- */

function createReportView(report) {
  const rows = report.rows();
  const metrics = report.metrics(rows);

  const exportButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--primary reports-view__export',
      onclick: () => exportReport(report, rows),
    },
    createIcon('download', 'icon'),
    'Export CSV',
  );

  return h(
    'article',
    {
      class: 'panel reports-view',
      id: 'report-view',
      dataset: { report: report.id },
      'aria-labelledby': 'report-title',
    },
    h(
      'header',
      { class: 'reports-view__head' },
      h('span', { class: 'reports-view__icon', 'aria-hidden': 'true' }, createIcon(report.icon, 'icon')),
      h(
        'div',
        { class: 'reports-view__heading' },
        h(
          'div',
          { class: 'reports-view__title-row' },
          h('h2', { class: 'reports-view__title', id: 'report-title' }, report.title),
          h('span', { class: 'chip' }, report.window),
        ),
        h('p', { class: 'reports-view__desc' }, report.description),
      ),
      exportButton,
    ),
    h(
      'dl',
      { class: 'reports-metrics', 'aria-label': `${report.title} headline metrics` },
      ...metrics.map((metric) =>
        h(
          'div',
          { class: 'reports-metric' },
          h('dt', null, metric.label),
          h('dd', null, metric.value),
        ),
      ),
    ),
    createPreviewTable(report, rows),
    h(
      'footer',
      { class: 'reports-view__foot' },
      h('span', null, `${rows.length} ${rows.length === 1 ? 'row' : 'rows'} · ${report.window}`),
      h('span', null, `Sample workspace data as of ${formatDate(DATA_AS_OF.toISOString().slice(0, 10), 'short')}`),
    ),
  );
}

/* --------------------------------------------------------------------------
   Page
   -------------------------------------------------------------------------- */

export function renderReports({ root, query }) {
  const report = getReport(query?.report);

  root.append(
    createPageIntro({
      description:
        'Ready-made views of revenue, customers, projects and traffic. Pick a report to preview it, then export the full dataset as a CSV file.',
    }),
    h('div', { class: 'reports-layout' }, createReportsNav(report.id), createReportView(report)),
  );

  // On narrow screens the picker becomes a horizontal strip; keep the active
  // report visible when someone lands on a deep link such as ?report=geography.
  const activeItem = root.querySelector('.reports-nav__item[aria-current="page"]');
  if (activeItem && window.matchMedia('(max-width: 1023px)').matches) {
    activeItem.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
