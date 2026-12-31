import { PROJECT_STATUSES, PROJECT_STATUS_META, projects } from '../data.js';
import { createIcon } from '../icons.js';
import { buildHash } from '../navigation.js';
import {
  createAvatar,
  createBadge,
  createEmptyState,
  createPageIntro,
  createProgressBar,
} from '../ui.js';
import { downloadCSV, formatDate, formatNumber, formatPercent, h, showToast } from '../utils.js';

const BAR_TONES = {
  violet: 'accent',
  blue: 'blue',
  teal: 'teal',
  amber: 'amber',
  rose: 'rose',
};

const CATEGORY_ICONS = {
  Design: 'palette',
  Mobile: 'smartphone',
  Platform: 'layers',
  Web: 'monitor',
  Data: 'analytics',
  Integrations: 'link',
};

/* --------------------------------------------------------------------------
   Shared helpers
   -------------------------------------------------------------------------- */

function statusMeta(project) {
  return PROJECT_STATUS_META[project.status] ?? { label: project.status, tone: 'neutral' };
}

function categoryIcon(project) {
  return CATEGORY_ICONS[project.category] ?? 'projects';
}

function barTone(project) {
  if (project.status === 'completed') return 'success';
  if (project.status === 'at-risk') return 'amber';
  if (project.status === 'planning') return 'accent';
  return BAR_TONES[project.tone] ?? 'accent';
}

function milestoneStats(project) {
  const done = project.milestones.filter((milestone) => milestone.done).length;
  return { done, total: project.milestones.length };
}

function peopleLabel(count) {
  return `${formatNumber(count)} ${count === 1 ? 'person' : 'people'}`;
}

function createProjectIcon(project, size = 'md') {
  return h(
    'span',
    { class: 'project-icon', dataset: { size }, 'aria-hidden': 'true' },
    createIcon(categoryIcon(project), 'icon'),
  );
}

function createRiskNote(project) {
  if (!project.riskNote) return null;
  return h(
    'p',
    { class: 'risk-note' },
    h('span', { class: 'risk-note__icon', 'aria-hidden': 'true' }, createIcon('alert', 'icon')),
    h('span', null, h('span', { class: 'sr-only' }, 'Risk: '), project.riskNote),
  );
}

function createMilestoneList(project) {
  return h(
    'ul',
    { class: 'milestone-list', 'aria-label': `${project.name} milestones` },
    ...project.milestones.map((milestone) =>
      h(
        'li',
        { class: 'milestone', dataset: { done: String(milestone.done) } },
        h(
          'span',
          { class: 'milestone__mark', 'aria-hidden': 'true' },
          milestone.done ? createIcon('check', 'icon') : null,
        ),
        h('span', { class: 'milestone__title' }, milestone.title),
        h('span', { class: 'sr-only' }, milestone.done ? ' completed ' : ' due '),
        h('span', { class: 'milestone__date' }, milestone.date),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Portfolio summary tiles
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

function createProjectStats() {
  const total = projects.length;
  const byStatus = (status) => projects.filter((project) => project.status === status).length;
  const active = byStatus('active');
  const atRisk = byStatus('at-risk');
  const planning = byStatus('planning');
  const inFlight = total - byStatus('completed');
  const categories = new Set(projects.map((project) => project.category)).size;
  const tasksDone = projects.reduce((sum, project) => sum + project.tasksDone, 0);
  const tasksTotal = projects.reduce((sum, project) => sum + project.tasksTotal, 0);
  const riskProjects = projects.filter((project) => project.status === 'at-risk');

  const riskNote =
    riskProjects.length === 0
      ? 'Nothing flagged right now'
      : riskProjects.length === 1
        ? `${riskProjects[0].name} is behind schedule`
        : `${riskProjects.length} projects need a closer look`;

  const tiles = [
    {
      id: 'total',
      label: 'Total projects',
      value: formatNumber(total),
      note: `Across ${categories} categories`,
      icon: 'projects',
      tone: 'accent',
    },
    {
      id: 'inflight',
      label: 'In flight',
      value: formatNumber(inFlight),
      note: `${active} active · ${atRisk} at risk · ${planning} planning`,
      icon: 'activity',
      tone: 'sky',
    },
    {
      id: 'tasks',
      label: 'Tasks completed',
      value: `${formatNumber(tasksDone)} / ${formatNumber(tasksTotal)}`,
      note: `${formatPercent((tasksDone / tasksTotal) * 100, 0)} of all tasks`,
      icon: 'check-circle',
      tone: 'mint',
    },
    {
      id: 'attention',
      label: 'Needs attention',
      value: formatNumber(riskProjects.length),
      note: riskNote,
      icon: 'alert',
      tone: 'amber',
    },
  ];

  return h(
    'section',
    { class: 'project-stats', 'aria-label': 'Project portfolio summary' },
    ...tiles.map(createStatTile),
  );
}

/* --------------------------------------------------------------------------
   Project cards
   -------------------------------------------------------------------------- */

function createProjectCard(project, onOpen) {
  const status = statusMeta(project);
  const milestones = milestoneStats(project);
  const extra = Math.max(0, project.teamCount - project.team.length);
  const teamNames = project.team.map((member) => member.name).join(', ');
  const teamLabel = `Team: ${teamNames}${extra > 0 ? ` and ${extra} more` : ''}`;
  const titleId = `project-name-${project.id}`;

  return h(
    'article',
    {
      class: 'panel project-card project-tone',
      dataset: { id: project.id, status: project.status, tone: project.tone },
      'aria-labelledby': titleId,
    },
    h(
      'header',
      { class: 'project-card__head' },
      createProjectIcon(project),
      h(
        'div',
        { class: 'project-card__heading' },
        h(
          'div',
          { class: 'project-card__title-row' },
          h(
            'h3',
            { class: 'project-card__name' },
            h(
              'button',
              {
                type: 'button',
                class: 'project-card__name-btn',
                id: titleId,
                title: `View details for ${project.name}`,
                onclick: () => onOpen(project.id),
              },
              project.name,
            ),
          ),
          createBadge(status.label, status.tone),
        ),
        h(
          'p',
          { class: 'project-card__meta' },
          h('span', { class: 'project-card__category' }, project.category),
          h(
            'span',
            { class: 'project-card__timeline' },
            h('span', { 'aria-hidden': 'true' }, '·'),
            h('time', { datetime: project.startDate }, formatDate(project.startDate, 'dayMonth')),
            h('span', { 'aria-hidden': 'true' }, '–'),
            h('time', { datetime: project.dueDate }, formatDate(project.dueDate, 'dayMonth')),
          ),
        ),
      ),
    ),
    h('p', { class: 'project-card__desc' }, project.description),
    createRiskNote(project),
    h(
      'div',
      { class: 'project-card__progress' },
      h(
        'div',
        { class: 'project-card__progress-head' },
        h('span', { class: 'project-card__progress-label' }, 'Progress'),
        h(
          'span',
          { class: 'project-card__progress-value' },
          h('strong', null, `${project.progress}%`),
          ` · ${project.tasksDone} of ${project.tasksTotal} tasks`,
        ),
      ),
      createProgressBar({
        value: project.progress,
        label: `${project.name} progress`,
        tone: barTone(project),
      }),
    ),
    h(
      'div',
      { class: 'project-card__milestones' },
      h(
        'div',
        { class: 'project-card__milestones-head' },
        h('h4', { class: 'project-card__milestones-title' }, 'Milestones'),
        h(
          'span',
          { class: 'project-card__milestones-count' },
          `${milestones.done} of ${milestones.total} complete`,
        ),
      ),
      createMilestoneList(project),
    ),
    h(
      'footer',
      { class: 'project-card__foot' },
      h(
        'div',
        { class: 'project-card__team' },
        h('span', { class: 'project-card__team-label', 'aria-hidden': 'true' }, 'Team'),
        h(
          'div',
          { class: 'team-stack', role: 'img', 'aria-label': teamLabel },
          ...project.team.map((member) =>
            createAvatar({
              initials: member.initials,
              name: member.name,
              tone: member.tone,
              size: 'sm',
            }),
          ),
          extra > 0 ? h('span', { class: 'team-stack__more', 'aria-hidden': 'true' }, `+${extra}`) : null,
        ),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--ghost btn--sm project-card__details',
          'aria-label': `View details for ${project.name}`,
          onclick: () => onOpen(project.id),
        },
        'View details',
        createIcon('arrow-right', 'icon'),
      ),
    ),
  );
}

/* --------------------------------------------------------------------------
   Project detail dialog
   -------------------------------------------------------------------------- */

function createFact(label, value) {
  return h('div', { class: 'project-detail__stat' }, h('dt', null, label), h('dd', null, value));
}

function buildProjectDialog(project) {
  const status = statusMeta(project);
  const milestones = milestoneStats(project);
  const extra = Math.max(0, project.teamCount - project.team.length);

  const dialog = h('dialog', {
    class: 'dialog project-dialog project-tone',
    'aria-labelledby': 'project-dialog-title',
    tabindex: '-1',
    dataset: { tone: project.tone, project: project.id },
  });

  const closeButton = h(
    'button',
    {
      type: 'button',
      class: 'icon-btn dialog__close',
      'aria-label': 'Close project details',
      onclick: () => dialog.close('close'),
    },
    createIcon('close', 'icon'),
  );

  const header = h(
    'div',
    { class: 'dialog__header' },
    createProjectIcon(project, 'lg'),
    h(
      'div',
      { class: 'dialog__heading' },
      h(
        'div',
        { class: 'project-dialog__title-row' },
        h('h2', { class: 'dialog__title', id: 'project-dialog-title' }, project.name),
        createBadge(status.label, status.tone),
      ),
      h('p', { class: 'dialog__description' }, `${project.category} · Led by ${project.owner.name}`),
    ),
    closeButton,
  );

  const progress = h(
    'section',
    { class: 'project-dialog__progress', 'aria-label': 'Delivery progress' },
    h(
      'div',
      { class: 'project-dialog__progress-head' },
      h('span', { class: 'project-dialog__progress-label' }, 'Delivery progress'),
      h(
        'span',
        { class: 'project-dialog__progress-value' },
        h('strong', null, `${project.progress}%`),
        ` · ${project.tasksDone} of ${project.tasksTotal} tasks done`,
      ),
    ),
    createProgressBar({
      value: project.progress,
      label: `${project.name} delivery progress`,
      tone: barTone(project),
    }),
  );

  const facts = h(
    'dl',
    { class: 'project-detail__stats' },
    createFact(
      'Start date',
      h('time', { datetime: project.startDate }, formatDate(project.startDate, 'short')),
    ),
    createFact(
      project.status === 'completed' ? 'Completed' : 'Due date',
      h('time', { datetime: project.dueDate }, formatDate(project.dueDate, 'short')),
    ),
    createFact('Tasks complete', `${project.tasksDone} of ${project.tasksTotal}`),
    createFact('Team', peopleLabel(project.teamCount)),
  );

  const milestoneSection = h(
    'section',
    { class: 'project-dialog__section' },
    h(
      'div',
      { class: 'project-dialog__section-head' },
      h('h3', { class: 'project-dialog__section-title' }, 'Milestones'),
      h(
        'span',
        { class: 'project-dialog__section-count' },
        `${milestones.done} of ${milestones.total} complete`,
      ),
    ),
    createMilestoneList(project),
  );

  const teamSection = h(
    'section',
    { class: 'project-dialog__section' },
    h(
      'div',
      { class: 'project-dialog__section-head' },
      h('h3', { class: 'project-dialog__section-title' }, 'Project team'),
      h('span', { class: 'project-dialog__section-count' }, peopleLabel(project.teamCount)),
    ),
    h(
      'ul',
      { class: 'project-team' },
      ...project.team.map((member) =>
        h(
          'li',
          { class: 'project-team__member' },
          createAvatar({
            initials: member.initials,
            name: member.name,
            tone: member.tone,
            size: 'sm',
          }),
          h('span', { class: 'project-team__name' }, member.name),
          member.name === project.owner.name ? h('span', { class: 'chip' }, 'Owner') : null,
        ),
      ),
    ),
    extra > 0
      ? h(
          'p',
          { class: 'project-dialog__more' },
          `+${extra} more ${extra === 1 ? 'contributor' : 'contributors'} on this project`,
        )
      : null,
  );

  dialog.append(
    header,
    h(
      'div',
      { class: 'dialog__body project-dialog__body' },
      h('p', { class: 'project-dialog__desc' }, project.description),
      createRiskNote(project),
      progress,
      facts,
      milestoneSection,
      teamSection,
    ),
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

export function renderProjects({ root, query }) {
  let activeFilter = 'all';
  let currentDialog = null;
  const cards = new Map();
  const filterButtons = new Map();

  function closeDialog({ updateHash = true } = {}) {
    const dialog = currentDialog;
    if (!dialog) return;
    currentDialog = null;
    if (dialog.open) dialog.close('close');
    dialog.remove();
    if (updateHash) window.history.replaceState(null, '', buildHash('projects'));
  }

  function openProject(id) {
    const project = projects.find((item) => item.id === id);
    if (!project) return;

    closeDialog({ updateHash: false });

    const dialog = buildProjectDialog(project);
    currentDialog = dialog;
    dialog.addEventListener('close', () => {
      if (currentDialog === dialog) {
        currentDialog = null;
        dialog.remove();
        window.history.replaceState(null, '', buildHash('projects'));
      } else {
        dialog.remove();
      }
    });

    document.body.append(dialog);
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    window.history.replaceState(null, '', buildHash('projects', { focus: project.id }));

    const card = cards.get(project.id);
    if (card) {
      card.classList.remove('is-highlighted');
      void card.offsetWidth;
      card.classList.add('is-highlighted');
      window.setTimeout(() => card.classList.remove('is-highlighted'), 1800);
    }
  }

  const statusRegion = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });

  function setFilter(status) {
    activeFilter = status;
    filterButtons.forEach((button, id) => {
      button.setAttribute('aria-pressed', String(id === activeFilter));
    });

    let visible = 0;
    cards.forEach((card) => {
      const show = activeFilter === 'all' || card.dataset.status === activeFilter;
      card.hidden = !show;
      if (show) visible += 1;
    });

    emptyState.hidden = visible > 0;
    statusRegion.textContent = `${visible} of ${projects.length} projects shown`;
  }

  function exportProjects() {
    const rows = projects.filter(
      (project) => activeFilter === 'all' || project.status === activeFilter,
    );
    const filename = downloadCSV(
      'nexus-projects.csv',
      [
        { label: 'Project ID', key: 'id' },
        { label: 'Name', key: 'name' },
        { label: 'Category', key: 'category' },
        { label: 'Status', value: (row) => statusMeta(row).label },
        { label: 'Progress (%)', value: (row) => row.progress },
        { label: 'Tasks completed', value: (row) => row.tasksDone },
        { label: 'Total tasks', value: (row) => row.tasksTotal },
        { label: 'Start date', value: (row) => row.startDate },
        { label: 'Due date', value: (row) => row.dueDate },
        { label: 'Owner', value: (row) => row.owner.name },
        { label: 'Team size', value: (row) => row.teamCount },
        { label: 'Milestones complete', value: (row) => milestoneStats(row).done },
        { label: 'Total milestones', value: (row) => milestoneStats(row).total },
        { label: 'Description', key: 'description' },
        { label: 'Risk note', value: (row) => row.riskNote ?? '' },
      ],
      rows,
    );
    showToast(`Exported ${rows.length} ${rows.length === 1 ? 'project' : 'projects'} to ${filename}`);
  }

  const exportButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary btn--sm',
      title: 'Export the projects that match the current filter',
      onclick: exportProjects,
    },
    createIcon('download', 'icon'),
    'Export CSV',
  );

  const counts = Object.fromEntries(
    PROJECT_STATUSES.map((status) => [
      status.id,
      status.id === 'all'
        ? projects.length
        : projects.filter((project) => project.status === status.id).length,
    ]),
  );

  const filterGroup = h(
    'div',
    { class: 'projects-filter', role: 'group', 'aria-label': 'Filter projects by status' },
    ...PROJECT_STATUSES.map((status) => {
      const button = h(
        'button',
        {
          type: 'button',
          class: 'filter-chip',
          dataset: { status: status.id },
          'aria-pressed': String(status.id === 'all'),
          onclick: () => setFilter(status.id),
        },
        status.label,
        h('span', { class: 'filter-chip__count' }, String(counts[status.id])),
      );
      filterButtons.set(status.id, button);
      return button;
    }),
  );

  const grid = h(
    'div',
    { class: 'projects-grid', id: 'projects-grid' },
    ...projects.map((project) => {
      const card = createProjectCard(project, openProject);
      cards.set(project.id, card);
      return card;
    }),
  );

  const emptyState = h(
    'div',
    { class: 'panel projects-empty', hidden: true },
    createEmptyState({
      icon: 'projects',
      title: 'No projects with this status',
      message: 'Pick another status to see the rest of the portfolio.',
    }),
  );

  root.append(
    createPageIntro({
      description:
        'Track every initiative from kickoff to launch — see what is on track, what needs attention and how much work is left before the due date.',
      actions: [exportButton],
    }),
    createProjectStats(),
    filterGroup,
    statusRegion,
    grid,
    emptyState,
  );

  if (query?.focus) {
    const card = cards.get(query.focus);
    if (card) card.scrollIntoView({ block: 'center', behavior: 'instant' });
    openProject(query.focus);
  }

  return () => {
    closeDialog({ updateHash: false });
  };
}
