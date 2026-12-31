import { SNAPSHOT_TIME, customers } from '../../data.js';
import { createIcon } from '../../icons.js';
import { createAvatar, createProgressBar, createStatusBadge } from '../../ui.js';
import { formatCurrency, formatRelativeTime, h } from '../../utils.js';

const FEATURED_IDS = ['c-01', 'c-08', 'c-07', 'c-11'];

function healthTone(score) {
  if (score >= 85) return 'success';
  if (score >= 60) return 'accent';
  return 'danger';
}

function createCustomerTile(customer) {
  const healthToneName = healthTone(customer.health);

  return h(
    'article',
    { class: 'customer-tile', dataset: { customer: customer.id } },
    h(
      'div',
      { class: 'customer-tile__head' },
      createAvatar({ initials: customer.initials, name: customer.name, tone: customer.tone, size: 'lg' }),
      h(
        'div',
        { class: 'customer-tile__identity' },
        h('p', { class: 'customer-tile__name' }, customer.name),
        h('p', { class: 'customer-tile__company' }, customer.company),
      ),
    ),
    h(
      'div',
      { class: 'customer-tile__tags' },
      h('span', { class: 'chip' }, `${customer.plan} plan`),
      createStatusBadge(customer.status),
    ),
    h(
      'dl',
      { class: 'customer-tile__stats' },
      h('div', { class: 'customer-tile__stat' }, h('dt', null, 'MRR'), h('dd', null, `${formatCurrency(customer.mrr)}/mo`)),
      h('div', { class: 'customer-tile__stat' }, h('dt', null, 'Seats'), h('dd', null, String(customer.seats))),
    ),
    h(
      'div',
      { class: 'customer-tile__health' },
      h(
        'div',
        { class: 'customer-tile__health-row' },
        h('span', { class: 'customer-tile__health-label' }, 'Health'),
        h('span', { class: 'customer-tile__health-value tabular-nums' }, `${customer.health} / 100`),
      ),
      createProgressBar({
        value: customer.health,
        label: `${customer.name} account health`,
        tone: healthToneName,
      }),
    ),
    h(
      'p',
      { class: 'customer-tile__activity' },
      createIcon('clock', 'icon icon--xs'),
      `Active ${formatRelativeTime(customer.lastActive, SNAPSHOT_TIME)}`,
    ),
  );
}

export function createCustomersCard() {
  const featured = FEATURED_IDS.map((id) => customers.find((customer) => customer.id === id)).filter(Boolean);

  const card = h(
    'article',
    {
      class: 'panel dash-card customers-card overview-grid__wide',
      id: 'customers',
      'data-section': 'customers',
      'aria-labelledby': 'customers-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'customers-title' }, 'Customer summaries'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'A quick pulse check on key accounts, from health scores to recurring revenue.',
        ),
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/customers' },
        'View all customers',
        createIcon('arrow-right', 'icon'),
      ),
    ),
    h('div', { class: 'customer-tiles' }, ...featured.map(createCustomerTile)),
  );

  return { element: card };
}
