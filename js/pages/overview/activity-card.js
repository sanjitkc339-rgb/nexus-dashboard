import { activityFeed } from '../../data.js';
import { createIcon } from '../../icons.js';
import { h } from '../../utils.js';

export function createActivityCard() {
  const card = h(
    'article',
    {
      class: 'panel dash-card activity-card',
      id: 'activity',
      'data-section': 'activity',
      'aria-labelledby': 'activity-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'activity-title' }, 'Activity'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          'Latest events across billing, projects and customers.',
        ),
      ),
    ),
    h(
      'ol',
      { class: 'activity-list' },
      ...activityFeed.map((item) =>
        h(
          'li',
          { class: 'activity-item' },
          h(
            'span',
            { class: 'activity-item__icon', dataset: { tone: item.tone }, 'aria-hidden': 'true' },
            createIcon(item.icon, 'icon'),
          ),
          h(
            'div',
            { class: 'activity-item__body' },
            h('p', { class: 'activity-item__title' }, item.title),
            h('p', { class: 'activity-item__detail' }, item.detail),
          ),
          h('span', { class: 'activity-item__time' }, item.time),
        ),
      ),
    ),
    h(
      'div',
      { class: 'dash-card__foot' },
      h('p', { class: 'dash-card__note' }, '8 events in the last 48 hours'),
    ),
  );

  return { element: card };
}
