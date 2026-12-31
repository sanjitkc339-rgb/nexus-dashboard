import { createIcon } from './icons.js';
import { toggleSidebar } from './navigation.js';
import { openSearch } from './search.js';
import { toggleTheme } from './theme.js';
import { h, isEditableTarget, MOD_KEY } from './utils.js';

const SHORTCUT_GROUPS = [
  {
    id: 'general',
    title: 'General',
    items: [
      { label: 'Open search', keys: [MOD_KEY, 'K'] },
      { label: 'Show keyboard shortcuts', keys: ['?'] },
      { label: 'Close a dialog, menu or panel', keys: ['Esc'] },
    ],
  },
  {
    id: 'search',
    title: 'Search',
    items: [
      { label: 'Move between results', keys: ['↑', '↓'] },
      { label: 'Open the highlighted result', keys: ['Enter'] },
    ],
  },
  {
    id: 'appearance',
    title: 'Appearance',
    items: [{ label: 'Toggle light and dark theme', keys: ['T'] }],
  },
  {
    id: 'navigation',
    title: 'Navigation',
    items: [{ label: 'Collapse or expand the sidebar', keys: ['['] }],
  },
];

let dialog = null;
let initialized = false;

function createShortcutRow(item) {
  return h(
    'div',
    { class: 'shortcut-row' },
    h('dt', { class: 'shortcut-row__label' }, item.label),
    h(
      'dd',
      { class: 'shortcut-row__keys' },
      ...item.keys.map((key) => h('kbd', { class: 'kbd' }, key)),
    ),
  );
}

function createShortcutsDialog() {
  const closeButton = h(
    'button',
    { type: 'button', class: 'icon-btn dialog__close', 'aria-label': 'Close keyboard shortcuts' },
    createIcon('close', 'icon'),
  );

  const element = h(
    'dialog',
    { class: 'dialog shortcuts-dialog', 'aria-labelledby': 'shortcuts-title' },
    h(
      'div',
      { class: 'dialog__header' },
      h(
        'div',
        { class: 'dialog__heading' },
        h('h2', { class: 'dialog__title', id: 'shortcuts-title' }, 'Keyboard shortcuts'),
        h(
          'p',
          { class: 'dialog__description' },
          'Move around Nexus Dashboard without leaving the keyboard.',
        ),
      ),
      closeButton,
    ),
    h(
      'div',
      { class: 'shortcut-groups' },
      ...SHORTCUT_GROUPS.map((group) =>
        h(
          'section',
          { class: 'shortcut-group', 'aria-labelledby': `shortcut-group-${group.id}` },
          h(
            'h3',
            { class: 'shortcut-group__title', id: `shortcut-group-${group.id}` },
            group.title,
          ),
          h('dl', { class: 'shortcut-list' }, ...group.items.map(createShortcutRow)),
        ),
      ),
    ),
    h(
      'div',
      { class: 'dialog__footer' },
      h(
        'p',
        { class: 'dialog__hint' },
        'Shortcuts are paused while typing in a field. Press ',
        h('kbd', { class: 'kbd' }, '?'),
        ' anytime to reopen this list.',
      ),
      h(
        'button',
        { type: 'button', class: 'btn btn--secondary', onclick: () => element.close() },
        'Done',
      ),
    ),
  );

  closeButton.addEventListener('click', () => element.close());
  element.addEventListener('click', (event) => {
    if (event.target === element) element.close();
  });

  return element;
}

export function openShortcutsDialog() {
  if (!dialog) {
    dialog = createShortcutsDialog();
    document.body.append(dialog);
  }
  if (!dialog.open) dialog.showModal();
}

function handleKeydown(event) {
  if (event.defaultPrevented || event.repeat) return;

  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
    return;
  }

  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (isEditableTarget(event.target)) return;
  if (dialog?.open || document.querySelector('dialog[open]')) return;
  if (document.getElementById('app')?.classList.contains('is-drawer-open')) return;

  if (event.key === '?') {
    event.preventDefault();
    openShortcutsDialog();
  } else if (event.key === 't' || event.key === 'T') {
    event.preventDefault();
    toggleTheme();
  } else if (event.key === '[') {
    event.preventDefault();
    toggleSidebar();
  }
}

export function initShortcuts() {
  if (initialized) return;
  initialized = true;
  document.addEventListener('keydown', handleKeydown);
}
