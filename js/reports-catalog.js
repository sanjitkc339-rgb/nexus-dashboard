import {
  PROJECT_STATUS_META,
  customers,
  deviceBreakdown,
  funnelSteps,
  geography,
  projects,
  revenueRanges,
  topPages,
  trafficSources,
  transactions,
} from './data.js';
import {
  formatCurrency,
  formatDate,
  formatDuration,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from './utils.js';

const yearOfRevenue = revenueRanges['12m'];
const totalFunnelVisitors = funnelSteps[0].value;

function share(part, whole) {
  return whole ? (part / whole) * 100 : 0;
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Built-in report definitions. Each report exposes tabular rows for the
 * preview table and CSV export plus a few headline metrics for its header.
 */
export const REPORTS = [
  {
    id: 'revenue',
    title: 'Revenue summary',
    description: 'Monthly gross revenue with a side-by-side comparison to the previous 12 months.',
    icon: 'wallet',
    window: 'Last 12 months',
    columns: [
      { key: 'month', label: 'Month' },
      { key: 'revenue', label: 'Revenue (USD)', align: 'right', format: 'currency' },
      { key: 'previous', label: 'Previous period (USD)', align: 'right', format: 'currency' },
      { key: 'change', label: 'Change (%)', align: 'right', format: 'signedPercent', decimals: 1 },
    ],
    rows() {
      return yearOfRevenue.fullLabels.map((month, index) => {
        const revenue = yearOfRevenue.values[index];
        const previous = yearOfRevenue.previous[index];
        return {
          month,
          revenue,
          previous,
          change: ((revenue - previous) / previous) * 100,
        };
      });
    },
    csv: {
      change: (value) => value.toFixed(1),
    },
    metrics() {
      return [
        { label: 'Total revenue', value: formatCurrency(yearOfRevenue.total) },
        { label: 'Previous period', value: formatCurrency(yearOfRevenue.previousTotal) },
        { label: 'Growth', value: formatSignedPercent(yearOfRevenue.change) },
      ];
    },
  },
  {
    id: 'transactions',
    title: 'Transactions ledger',
    description: 'Every payment, refund and failed charge captured in the current billing window.',
    icon: 'card',
    window: 'Last 7 days',
    columns: [
      { key: 'id', label: 'Order' },
      { key: 'customer', label: 'Customer' },
      { key: 'company', label: 'Company' },
      { key: 'date', label: 'Date', format: 'date' },
      { key: 'plan', label: 'Plan' },
      { key: 'billing', label: 'Billing' },
      { key: 'amount', label: 'Amount (USD)', align: 'right', format: 'currency', decimals: 2 },
      { key: 'status', label: 'Status' },
      { key: 'method', label: 'Payment method' },
    ],
    rows() {
      return transactions.map((transaction) => ({ ...transaction }));
    },
    csv: {
      date: (value, row) => row.date,
      amount: (value) => value.toFixed(2),
    },
    metrics(rows) {
      const collected = rows.filter((row) => row.status === 'Paid');
      const attention = rows.filter((row) => row.status === 'Pending' || row.status === 'Failed');
      return [
        { label: 'Gross billed', value: formatCurrency(rows.reduce((sum, row) => sum + row.amount, 0), { decimals: 2 }) },
        { label: 'Collected', value: formatCurrency(collected.reduce((sum, row) => sum + row.amount, 0), { decimals: 2 }) },
        { label: 'Needs attention', value: `${attention.length} ${attention.length === 1 ? 'order' : 'orders'}` },
      ];
    },
  },
  {
    id: 'customers',
    title: 'Customer accounts',
    description: 'Plan, lifecycle status, recurring revenue and account health for every customer.',
    icon: 'customers',
    window: 'Current snapshot',
    columns: [
      { key: 'name', label: 'Customer' },
      { key: 'company', label: 'Company' },
      { key: 'plan', label: 'Plan' },
      { key: 'status', label: 'Status' },
      { key: 'mrr', label: 'MRR (USD)', align: 'right', format: 'currency' },
      { key: 'seats', label: 'Seats', align: 'right', format: 'number' },
      { key: 'health', label: 'Health', align: 'right', format: 'number' },
      { key: 'joined', label: 'Joined', format: 'date' },
    ],
    rows() {
      return customers.map((customer) => ({
        name: customer.name,
        company: customer.company,
        plan: customer.plan,
        status: customer.status,
        mrr: customer.mrr,
        seats: customer.seats,
        health: customer.health,
        joined: customer.joined,
      }));
    },
    csv: {
      joined: (value) => value,
    },
    metrics(rows) {
      const active = rows.filter((row) => row.status === 'Active');
      return [
        { label: 'Monthly recurring revenue', value: formatCurrency(rows.reduce((sum, row) => sum + row.mrr, 0)) },
        { label: 'Active accounts', value: `${active.length} of ${rows.length}` },
        { label: 'Average health', value: `${Math.round(average(rows.map((row) => row.health)))} / 100` },
      ];
    },
  },
  {
    id: 'projects',
    title: 'Project portfolio',
    description: 'Delivery status, ownership and completion progress for every active initiative.',
    icon: 'projects',
    window: 'Current quarter',
    columns: [
      { key: 'name', label: 'Project' },
      { key: 'category', label: 'Category' },
      { key: 'owner', label: 'Owner' },
      { key: 'status', label: 'Status' },
      { key: 'progress', label: 'Progress (%)', align: 'right', format: 'number' },
      { key: 'tasksDone', label: 'Tasks done', align: 'right', format: 'number' },
      { key: 'tasksTotal', label: 'Tasks total', align: 'right', format: 'number' },
      { key: 'dueDate', label: 'Due date', format: 'date' },
    ],
    rows() {
      return projects.map((project) => ({
        name: project.name,
        category: project.category,
        owner: project.owner.name,
        status: PROJECT_STATUS_META[project.status]?.label ?? project.status,
        progress: project.progress,
        tasksDone: project.tasksDone,
        tasksTotal: project.tasksTotal,
        dueDate: project.dueDate,
      }));
    },
    csv: {
      dueDate: (value) => value,
    },
    metrics(rows) {
      const inFlight = rows.filter((row) => row.status !== 'Completed');
      const atRisk = rows.filter((row) => row.status === 'At risk');
      return [
        { label: 'Projects in flight', value: `${inFlight.length} of ${rows.length}` },
        { label: 'Needs attention', value: `${atRisk.length} at risk` },
        { label: 'Average completion', value: formatPercent(average(rows.map((row) => row.progress)), 0) },
      ];
    },
  },
  {
    id: 'traffic',
    title: 'Traffic sources',
    description: 'Sessions by acquisition channel with share of traffic and period-over-period change.',
    icon: 'globe',
    window: 'Last 30 days',
    columns: [
      { key: 'source', label: 'Source' },
      { key: 'sessions', label: 'Sessions', align: 'right', format: 'number' },
      { key: 'share', label: 'Share (%)', align: 'right', format: 'percent' },
      { key: 'change', label: 'Change vs previous period (%)', align: 'right', format: 'signedPercent' },
    ],
    rows() {
      return trafficSources.map((source) => ({
        source: source.label,
        sessions: source.sessions,
        share: source.share,
        change: source.change,
      }));
    },
    csv: {
      change: (value) => value.toFixed(1),
    },
    metrics(rows) {
      const total = rows.reduce((sum, row) => sum + row.sessions, 0);
      const top = [...rows].sort((a, b) => b.sessions - a.sessions)[0];
      const fastest = [...rows].sort((a, b) => b.change - a.change)[0];
      return [
        { label: 'Total sessions', value: formatNumber(total) },
        { label: 'Top source', value: `${top.source} · ${formatPercent(top.share)}` },
        { label: 'Fastest growing', value: `${fastest.source} · ${formatSignedPercent(fastest.change)}` },
      ];
    },
  },
  {
    id: 'pages',
    title: 'Top pages',
    description: 'The most visited marketing pages with engagement quality for each.',
    icon: 'layers',
    window: 'Last 30 days',
    columns: [
      { key: 'title', label: 'Page' },
      { key: 'path', label: 'Path' },
      { key: 'views', label: 'Views', align: 'right', format: 'number' },
      { key: 'visitors', label: 'Unique visitors', align: 'right', format: 'number' },
      { key: 'avgTime', label: 'Avg. time on page', align: 'right', format: 'duration' },
      { key: 'bounceRate', label: 'Bounce rate (%)', align: 'right', format: 'percent' },
    ],
    rows() {
      return topPages.map((page) => ({ ...page }));
    },
    csv: {
      bounceRate: (value) => value.toFixed(1),
    },
    metrics(rows) {
      const totalViews = rows.reduce((sum, row) => sum + row.views, 0);
      const weightedBounce =
        rows.reduce((sum, row) => sum + row.bounceRate * row.views, 0) / (totalViews || 1);
      return [
        { label: 'Total views', value: formatNumber(totalViews) },
        { label: 'Weighted bounce rate', value: formatPercent(weightedBounce) },
        { label: 'Most viewed', value: rows[0]?.title ?? '—' },
      ];
    },
  },
  {
    id: 'funnel',
    title: 'Conversion funnel',
    description: 'How visitors progress from first touch through signup, activation, trial and paid conversion.',
    icon: 'filter',
    window: 'Last 30 days',
    columns: [
      { key: 'step', label: 'Step' },
      { key: 'users', label: 'Users', align: 'right', format: 'number' },
      { key: 'shareOfVisitors', label: 'Share of visitors (%)', align: 'right', format: 'percent' },
      { key: 'stepConversion', label: 'Conversion from previous step (%)', align: 'right', format: 'percent' },
    ],
    rows() {
      return funnelSteps.map((step, index) => {
        const previous = funnelSteps[index - 1];
        return {
          step: step.label,
          users: step.value,
          shareOfVisitors: share(step.value, totalFunnelVisitors),
          stepConversion: previous ? share(step.value, previous.value) : null,
        };
      });
    },
    csv: {
      shareOfVisitors: (value) => value.toFixed(1),
      stepConversion: (value) => (value === null ? '' : value.toFixed(1)),
    },
    metrics(rows) {
      const paid = rows[rows.length - 1];
      return [
        { label: 'Visitors', value: formatNumber(totalFunnelVisitors) },
        { label: 'Paid conversions', value: formatNumber(paid.users) },
        { label: 'Visitor → paid', value: formatPercent(share(paid.users, totalFunnelVisitors), 2) },
      ];
    },
  },
  {
    id: 'devices',
    title: 'Device breakdown',
    description: 'How sessions split across desktop, mobile and tablet experiences.',
    icon: 'monitor',
    window: 'Last 30 days',
    columns: [
      { key: 'device', label: 'Device' },
      { key: 'sessions', label: 'Sessions', align: 'right', format: 'number' },
      { key: 'share', label: 'Share (%)', align: 'right', format: 'percent' },
    ],
    rows() {
      return deviceBreakdown.map((device) => ({
        device: device.label,
        sessions: device.sessions,
        share: device.share,
      }));
    },
    metrics(rows) {
      const top = [...rows].sort((a, b) => b.sessions - a.sessions)[0];
      return [
        { label: 'Total sessions', value: formatNumber(rows.reduce((sum, row) => sum + row.sessions, 0)) },
        { label: 'Leading device', value: `${top.device} · ${formatPercent(top.share, 0)}` },
        { label: 'Devices tracked', value: String(rows.length) },
      ];
    },
  },
  {
    id: 'geography',
    title: 'Sessions by country',
    description: 'Where your audience is located, ranked by session volume and share.',
    icon: 'globe',
    window: 'Last 30 days',
    columns: [
      { key: 'country', label: 'Country' },
      { key: 'sessions', label: 'Sessions', align: 'right', format: 'number' },
      { key: 'share', label: 'Share (%)', align: 'right', format: 'percent' },
    ],
    rows() {
      return geography.map((entry) => ({ ...entry }));
    },
    metrics(rows) {
      const top = [...rows].sort((a, b) => b.sessions - a.sessions)[0];
      return [
        { label: 'Total sessions', value: formatNumber(rows.reduce((sum, row) => sum + row.sessions, 0)) },
        { label: 'Top market', value: `${top.country} · ${formatPercent(top.share)}` },
        { label: 'Markets tracked', value: String(rows.length) },
      ];
    },
  },
];

export const REPORT_IDS = REPORTS.map((report) => report.id);

export function getReport(id) {
  return REPORTS.find((report) => report.id === id) ?? REPORTS[0];
}

/** Display string for a preview-table cell. */
export function formatReportCell(column, value) {
  if (value === null || value === undefined || value === '') return '—';
  const digits = column.decimals ?? 1;
  switch (column.format) {
    case 'currency':
      return formatCurrency(Number(value), { decimals: column.decimals ?? 0 });
    case 'number':
      return formatNumber(Number(value));
    case 'percent':
      return formatPercent(Number(value), digits);
    case 'signedPercent':
      return formatSignedPercent(Number(value), digits);
    case 'date':
      return formatDate(value, 'short');
    case 'duration':
      return formatDuration(Number(value));
    default:
      return String(value);
  }
}

/** Raw value for CSV export (unformatted numbers, ISO dates). */
export function reportCSVValue(report, column, row) {
  const value = row[column.key];
  const custom = report.csv?.[column.key];
  if (custom) return custom(value, row);
  return value ?? '';
}
