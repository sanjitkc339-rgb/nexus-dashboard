import {
  CUSTOMER_PLANS,
  CUSTOMER_STATUSES,
  SNAPSHOT_TIME,
  customers,
  transactions,
} from '../data.js';
import { createIcon } from '../icons.js';
import { buildHash } from '../navigation.js';
import { createDataTable } from '../table.js';
import { createAvatar, createPageIntro, createProgressBar, createStatusBadge } from '../ui.js';
import {
  downloadCSV,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  h,
  showToast,
} from '../utils.js';

/* --------------------------------------------------------------------------
   Shared helpers
   -------------------------------------------------------------------------- */

function healthTone(score) {
  if (score >= 85) return 'success';
  if (score >= 60) return 'accent';
  return 'danger';
}

/* --------------------------------------------------------------------------
   Account overview tiles
   -------------------------------------------------------------------------- */

function createStatTile(tile) {
  return h(
    'article',
    { class: 'panel stat-tile', dataset: { tone: tile.tone, stat: tile.id } },
    h(
      'div',
      { class: 'stat-tile__head' },
      h('span', { class: 'stat-tile__icon', 'aria-hidden': 'true' }, createIcon(tile.icon, 'icon')),
      h('span', { class: 'stat-tile__label' }, tile.label),
    ),
    h('p', { class: 'stat-tile__value' }, tile.value),
    h('p', { class: 'stat-tile__note' }, tile.note),
  );
}

function createCustomerStats() {
  const total = customers.length;
  const active = customers.filter((customer) => customer.status === 'Active').length;
  const paying = customers.filter((customer) => customer.mrr > 0).length;
  const mrr = customers.reduce((sum, customer) => sum + customer.mrr, 0);
  const needsAttention = customers.filter((customer) => customer.health < 50).length;

  const tiles = [
    {
      id: 'total',
      label: 'Total customers',
      value: formatNumber(total),
      note: `Across ${CUSTOMER_PLANS.length} plans`,
      icon: 'customers',
      tone: 'accent',
    },
    {
      id: 'active',
      label: 'Active accounts',
      value: formatNumber(active),
      note: `${formatPercent((active / total) * 100, 0)} of all accounts`,
      icon: 'check-circle',
      tone: 'mint',
    },
    {
      id: 'mrr',
      label: 'Recurring revenue',
      value: formatCurrency(mrr),
      note: `From ${paying} paying accounts`,
      icon: 'wallet',
      tone: 'sky',
    },
    {
      id: 'attention',
      label: 'Needs attention',
      value: formatNumber(needsAttention),
      note: 'Health score below 50',
      icon: 'alert',
      tone: 'amber',
    },
  ];

  return h(
    'section',
    { class: 'customer-stats', 'aria-label': 'Customer account summary' },
    ...tiles.map(createStatTile),
  );
}

/* --------------------------------------------------------------------------
   Customer detail dialog
   -------------------------------------------------------------------------- */

function createTransactionRow(tx) {
  return h(
    'li',
    { class: 'customer-tx', dataset: { id: tx.id } },
    h(
      'div',
      { class: 'customer-tx__main' },
      h('span', { class: 'cell-id' }, tx.id),
      h(
        'span',
        { class: 'customer-tx__meta' },
        `${tx.plan} · ${tx.billing} · ${formatDate(tx.date, 'short')}`,
      ),
    ),
    h(
      'div',
      { class: 'customer-tx__side' },
      createStatusBadge(tx.status),
      h('span', { class: 'customer-tx__amount tabular-nums' }, formatCurrency(tx.amount, { decimals: 2 })),
    ),
  );
}

function buildCustomerDialog(customer) {
  const history = transactions
    .filter((tx) => tx.email === customer.email || tx.customer === customer.name)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const dialog = h('dialog', {
    class: 'dialog customer-dialog',
    'aria-labelledby': 'customer-dialog-title',
    tabindex: '-1',
  });

  const closeButton = h(
    'button',
    {
      type: 'button',
      class: 'icon-btn dialog__close',
      'aria-label': 'Close customer details',
      onclick: () => dialog.close('close'),
    },
    createIcon('close', 'icon'),
  );

  const header = h(
    'div',
    { class: 'dialog__header' },
    createAvatar({ initials: customer.initials, name: customer.name, tone: customer.tone, size: 'lg' }),
    h(
      'div',
      { class: 'dialog__heading' },
      h('h2', { class: 'dialog__title', id: 'customer-dialog-title' }, customer.name),
      h('p', { class: 'dialog__description' }, `${customer.company} · ${customer.email}`),
    ),
    closeButton,
  );

  const tags = h(
    'div',
    { class: 'customer-dialog__tags' },
    h('span', { class: 'chip' }, `${customer.plan} plan`),
    createStatusBadge(customer.status),
    h('span', { class: 'chip' }, customer.country),
  );

  const stats = h(
    'dl',
    { class: 'customer-detail__stats' },
    h(
      'div',
      { class: 'customer-detail__stat' },
      h('dt', null, 'MRR'),
      h('dd', null, `${formatCurrency(customer.mrr)}/mo`),
    ),
    h(
      'div',
      { class: 'customer-detail__stat' },
      h('dt', null, 'Seats'),
      h('dd', null, formatNumber(customer.seats)),
    ),
    h(
      'div',
      { class: 'customer-detail__stat' },
      h('dt', null, 'Customer since'),
      h('dd', null, h('time', { datetime: customer.joined }, formatDate(customer.joined, 'short'))),
    ),
    h(
      'div',
      { class: 'customer-detail__stat' },
      h('dt', null, 'Last active'),
      h(
        'dd',
        { title: formatDateTime(customer.lastActive) },
        formatRelativeTime(customer.lastActive, SNAPSHOT_TIME),
      ),
    ),
  );

  const health = h(
    'div',
    { class: 'customer-detail__health' },
    h(
      'div',
      { class: 'customer-detail__health-row' },
      h('span', { class: 'customer-detail__health-label' }, 'Account health'),
      h('span', { class: 'customer-detail__health-value tabular-nums' }, `${customer.health} / 100`),
    ),
    createProgressBar({
      value: customer.health,
      label: `${customer.name} account health`,
      tone: healthTone(customer.health),
    }),
  );

  const historySection = h(
    'section',
    { class: 'customer-detail__history', 'aria-labelledby': 'customer-dialog-history-title' },
    h(
      'div',
      { class: 'customer-detail__history-head' },
      h('h3', { class: 'customer-detail__history-title', id: 'customer-dialog-history-title' }, 'Recent transactions'),
      h(
        'span',
        { class: 'customer-detail__history-count' },
        history.length === 0
          ? 'No orders yet'
          : `${history.length} ${history.length === 1 ? 'order' : 'orders'}`,
      ),
    ),
    history.length
      ? h('ul', { class: 'customer-tx-list' }, ...history.map(createTransactionRow))
      : h('p', { class: 'customer-detail__empty' }, 'No transactions on record yet for this account.'),
  );

  dialog.append(
    header,
    h('div', { class: 'dialog__body customer-dialog__body' }, tags, stats, health, historySection),
    h(
      'div',
      { class: 'dialog__footer' },
      h('button', { type: 'button', class: 'btn btn--secondary', onclick: () => dialog.close('close') }, 'Close'),
    ),
  );

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close('close');
  });

  return dialog;
}

/* --------------------------------------------------------------------------
   Page
   -------------------------------------------------------------------------- */

export function renderCustomers({ root, query }) {
  let currentDialog = null;
  let table;

  function openCustomer(id) {
    const customer = customers.find((item) => item.id === id);
    if (!customer) return;

    closeDialog({ updateHash: false });

    const dialog = buildCustomerDialog(customer);
    currentDialog = dialog;
    dialog.addEventListener('close', () => {
      if (currentDialog === dialog) {
        currentDialog = null;
        dialog.remove();
        window.history.replaceState(null, '', buildHash('customers'));
      } else {
        dialog.remove();
      }
    });

    document.body.append(dialog);
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    window.history.replaceState(null, '', buildHash('customers', { focus: customer.id }));
  }

  function closeDialog({ updateHash = true } = {}) {
    const dialog = currentDialog;
    if (!dialog) return;
    currentDialog = null;
    if (dialog.open) dialog.close('close');
    dialog.remove();
    if (updateHash) window.history.replaceState(null, '', buildHash('customers'));
  }

  function exportCustomers() {
    const rows = table ? table.getVisibleRows() : customers;
    const filename = downloadCSV(
      'nexus-customers.csv',
      [
        { label: 'Customer ID', key: 'id' },
        { label: 'Name', key: 'name' },
        { label: 'Email', key: 'email' },
        { label: 'Company', key: 'company' },
        { label: 'Plan', key: 'plan' },
        { label: 'Status', key: 'status' },
        { label: 'MRR (USD)', value: (row) => row.mrr },
        { label: 'Seats', value: (row) => row.seats },
        { label: 'Health score', value: (row) => row.health },
        { label: 'Country', key: 'country' },
        { label: 'Joined', value: (row) => row.joined },
        { label: 'Last active', value: (row) => row.lastActive },
      ],
      rows,
    );
    showToast(`Exported ${rows.length} ${rows.length === 1 ? 'customer' : 'customers'} to ${filename}`);
  }

  const exportButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary btn--sm',
      onclick: exportCustomers,
      title: 'Export the rows that match the current search and filters',
    },
    createIcon('download', 'icon'),
    'Export CSV',
  );

  table = createDataTable({
    id: 'customers-table',
    rows: customers,
    caption: 'Customer directory',
    pageSize: 6,
    pageSizeOptions: [6, 12],
    searchPlaceholder: 'Search customers…',
    searchText: (row) =>
      [row.id, row.name, row.email, row.company, row.plan, row.status, row.country].join(' '),
    filters: [
      {
        key: 'plan',
        label: 'Filter by plan',
        options: [
          { value: '', label: 'All plans' },
          ...CUSTOMER_PLANS.map((plan) => ({ value: plan, label: plan })),
        ],
      },
      {
        key: 'status',
        label: 'Filter by status',
        options: [
          { value: '', label: 'All statuses' },
          ...CUSTOMER_STATUSES.map((status) => ({ value: status, label: status })),
        ],
      },
    ],
    initialSort: { key: 'mrr', direction: 'desc' },
    labels: { one: 'customer', other: 'customers' },
    columns: [
      {
        key: 'name',
        label: 'Customer',
        sortable: true,
        render: (row) =>
          h(
            'div',
            { class: 'cell-entity' },
            createAvatar({ initials: row.initials, name: row.name, tone: row.tone, size: 'sm' }),
            h(
              'button',
              {
                type: 'button',
                class: 'cell-link',
                title: `View details for ${row.name}`,
                onclick: () => openCustomer(row.id),
              },
              h('span', { class: 'cell-entity__title' }, row.name),
              h('span', { class: 'cell-entity__sub' }, row.company),
            ),
          ),
      },
      {
        key: 'plan',
        label: 'Plan',
        sortable: true,
        render: (row) => h('span', { class: 'chip' }, row.plan),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (row) => createStatusBadge(row.status),
      },
      {
        key: 'mrr',
        label: 'MRR',
        align: 'right',
        sortable: true,
        initialDirection: 'desc',
        render: (row) => h('span', { class: 'cell-strong' }, formatCurrency(row.mrr)),
      },
      {
        key: 'health',
        label: 'Health',
        sortable: true,
        initialDirection: 'desc',
        render: (row) =>
          h(
            'div',
            { class: 'customer-health' },
            createProgressBar({
              value: row.health,
              label: `${row.name} account health`,
              tone: healthTone(row.health),
            }),
            h('span', { class: 'customer-health__score tabular-nums' }, String(row.health)),
          ),
      },
      {
        key: 'lastActive',
        label: 'Last active',
        sortable: true,
        sortValue: (row) => new Date(row.lastActive).getTime(),
        render: (row) =>
          h(
            'span',
            { class: 'cell-muted', title: formatDateTime(row.lastActive) },
            formatRelativeTime(row.lastActive, SNAPSHOT_TIME),
          ),
      },
    ],
    empty: {
      icon: 'customers',
      title: 'No customers match your search',
      message: 'Try a different name, company, plan or status.',
    },
    toolbarExtra: exportButton,
    onRowClick: (row) => openCustomer(row.id),
  });

  const directoryCard = h(
    'article',
    {
      class: 'panel dash-card customer-directory',
      id: 'customer-directory',
      'data-section': 'directory',
      'aria-labelledby': 'customer-directory-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'customer-directory-title' }, 'Customer directory'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'Search and filter every account, then open a customer to see plan, health and billing history.',
        ),
      ),
    ),
    table.element,
  );

  root.append(
    createPageIntro({
      description:
        'Keep track of every Sanjit & Prasansa account, from healthy long-term customers to trials that need a nudge.',
      actions: [],
    }),
    createCustomerStats(),
    directoryCard,
  );

  if (query?.focus) openCustomer(query.focus);

  return () => {
    closeDialog({ updateHash: false });
    table.destroy();
  };
}
