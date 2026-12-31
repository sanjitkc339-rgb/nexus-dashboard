import { TRANSACTION_STATUSES, transactions } from '../../data.js';
import { createIcon } from '../../icons.js';
import { createDataTable } from '../../table.js';
import { createAvatar, createStatusBadge } from '../../ui.js';
import { downloadCSV, formatCurrency, formatDate, h, showToast } from '../../utils.js';

function entityCell(row) {
  return h(
    'div',
    { class: 'cell-entity' },
    createAvatar({ initials: row.initials, name: row.customer, tone: row.tone, size: 'sm' }),
    h(
      'div',
      { class: 'cell-entity__text' },
      h('span', { class: 'cell-entity__title' }, row.customer),
      h('span', { class: 'cell-entity__sub' }, row.company),
    ),
  );
}

const COLUMNS = [
  {
    key: 'customer',
    label: 'Customer',
    sortable: true,
    sortValue: (row) => row.customer,
    render: entityCell,
  },
  {
    key: 'id',
    label: 'Order',
    sortable: true,
    render: (row) => h('span', { class: 'cell-id' }, row.id),
  },
  {
    key: 'date',
    label: 'Date',
    sortable: true,
    initialDirection: 'desc',
    sortValue: (row) => new Date(row.date).getTime(),
    render: (row) => formatDate(row.date, 'short'),
  },
  {
    key: 'plan',
    label: 'Plan',
    sortable: true,
    sortValue: (row) => row.plan,
    render: (row) => `${row.plan} · ${row.billing}`,
  },
  {
    key: 'amount',
    label: 'Amount',
    align: 'right',
    sortable: true,
    initialDirection: 'desc',
    render: (row) => h('span', { class: 'cell-strong' }, formatCurrency(row.amount, { decimals: 2 })),
  },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (row) => createStatusBadge(row.status),
  },
];

export function createTransactionsCard({ initialQuery = '' } = {}) {
  let table;

  function exportTransactions() {
    const rows = table ? table.getVisibleRows() : transactions;
    const filename = downloadCSV(
      'nexus-transactions.csv',
      [
        { label: 'Order', key: 'id' },
        { label: 'Customer', key: 'customer' },
        { label: 'Email', key: 'email' },
        { label: 'Company', key: 'company' },
        { label: 'Date', value: (row) => row.date },
        { label: 'Plan', key: 'plan' },
        { label: 'Billing', key: 'billing' },
        { label: 'Amount (USD)', value: (row) => row.amount.toFixed(2) },
        { label: 'Status', key: 'status' },
        { label: 'Payment method', key: 'method' },
      ],
      rows,
    );
    showToast(`Exported ${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'} to ${filename}`);
  }

  const exportButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary btn--sm',
      onclick: exportTransactions,
      title: 'Export the rows that match the current search and filters',
    },
    createIcon('download', 'icon'),
    'Export CSV',
  );

  table = createDataTable({
    id: 'transactions-table',
    rows: transactions,
    columns: COLUMNS,
    caption: 'Recent transactions',
    pageSize: 6,
    pageSizeOptions: [6, 10, 15],
    searchPlaceholder: 'Search transactions…',
    initialQuery,
    searchText: (row) =>
      [
        row.id,
        row.customer,
        row.email,
        row.company,
        row.plan,
        row.billing,
        row.status,
        row.method,
        formatCurrency(row.amount, { decimals: 2 }),
        formatDate(row.date, 'short'),
      ].join(' '),
    filters: [
      {
        key: 'status',
        label: 'Filter by status',
        options: [
          { value: '', label: 'All statuses' },
          ...TRANSACTION_STATUSES.map((status) => ({ value: status, label: status })),
        ],
      },
    ],
    initialSort: { key: 'date', direction: 'desc' },
    labels: { one: 'transaction', other: 'transactions' },
    empty: {
      icon: 'card',
      title: 'No transactions found',
      message: 'No transactions match your search and filters.',
    },
    toolbarExtra: exportButton,
  });

  const card = h(
    'article',
    {
      class: 'panel dash-card transactions-card overview-grid__wide',
      id: 'transactions',
      'data-section': 'transactions',
      'aria-labelledby': 'transactions-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'transactions-title' }, 'Recent transactions'),
        h('p', { class: 'dash-card__subtitle' }, 'Payments and invoices from the last seven days.'),
      ),
    ),
    table.element,
  );

  return {
    element: card,
    destroy() {
      table.destroy();
    },
  };
}
