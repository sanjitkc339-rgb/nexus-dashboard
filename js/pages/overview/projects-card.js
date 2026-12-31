import { PROJECT_STATUS_META, projects } from '../../data.js';
import { createIcon } from '../../icons.js';
import { createBadge, createProgressBar } from '../../ui.js';
import { formatDate, h } from '../../utils.js';

const BAR_TONES = {
  violet: 'accent',
  blue: 'blue',
  teal: 'teal',
  amber: 'amber',
  rose: 'rose',
};

function barTone(project) {
  if (project.status === 'completed') return 'success';
  if (project.status === 'at-risk') return 'amber';
  if (project.status === 'planning') return 'accent';
  return BAR_TONES[project.tone] ?? 'accent';
}

function createProjectItem(project) {
  const status = PROJECT_STATUS_META[project.status] ?? { label: project.status, tone: 'neutral' };

  return h(
    'li',
    { class: 'project-item', dataset: { status: project.status, tone: project.tone } },
    h(
      'div',
      { class: 'project-item__head' },
      h(
        'div',
        { class: 'project-item__title' },
        h('span', { class: 'project-item__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'project-item__name' }, project.name),
        createBadge(status.label, status.tone),
      ),
      h('span', { class: 'project-item__pct tabular-nums' }, `${project.progress}%`),
    ),
    createProgressBar({
      value: project.progress,
      label: `${project.name} progress`,
      tone: barTone(project),
    }),
    h(
      'div',
      { class: 'project-item__foot' },
      h('span', null, `${project.category} · ${project.tasksDone} of ${project.tasksTotal} tasks`),
      h(
        'span',
        { class: 'project-item__due' },
        project.status === 'completed'
          ? `Completed ${formatDate(project.dueDate, 'dayMonth')}`
          : `Due ${formatDate(project.dueDate, 'dayMonth')}`,
      ),
    ),
  );
}

export function createProjectsCard() {
  const active = projects.filter((project) => project.status !== 'completed').length;

  const card = h(
    'article',
    {
      class: 'panel dash-card projects-card',
      id: 'projects',
      'data-section': 'projects',
      'aria-labelledby': 'projects-title',
    },
    h(
      'div',
      { class: 'dash-card__head' },
      h(
        'div',
        { class: 'dash-card__heading' },
        h('h2', { class: 'dash-card__title', id: 'projects-title' }, 'Project progress'),
        h(
          'p',
          { class: 'dash-card__subtitle' },
          `${projects.length} initiatives · ${active} in flight this quarter.`,
        ),
      ),
      h(
        'a',
        { class: 'dash-card__link', href: '#/projects' },
        'All projects',
        createIcon('arrow-right', 'icon'),
      ),
    ),
    h('ul', { class: 'project-list' }, ...projects.map(createProjectItem)),
  );

  return { element: card };
}
