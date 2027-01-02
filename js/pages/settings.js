import { DEFAULT_SETTINGS, ROLES, TIMEZONES } from '../data.js';
import { confirmDialog } from '../confirm.js';
import { createIcon } from '../icons.js';
import { buildHash } from '../navigation.js';
import {
  ACCENTS,
  applyAppearance,
  getSettings,
  resetSettings,
  saveSettings,
} from '../settings.js';
import { getThemePreference, setThemePreference, THEME_EVENT } from '../theme.js';
import { createAvatar, createBadge, createPageIntro } from '../ui.js';
import { getInitials, h, showToast } from '../utils.js';

const SECTION_IDS = ['profile', 'appearance', 'notifications'];

const SECTION_COPY = {
  profile: {
    icon: 'user',
    tone: 'accent',
    title: 'Profile',
    description: 'Your name, contact email and role. This is how you appear across Sanjit & Prasansa.',
  },
  appearance: {
    icon: 'palette',
    tone: 'violet',
    title: 'Appearance',
    description:
      'Pick a theme, accent color and motion preference. Previews apply instantly and are saved with the rest of your settings.',
  },
  notifications: {
    icon: 'bell',
    tone: 'sky',
    title: 'Notifications',
    description: 'Choose which workspace updates and account alerts you want to receive.',
  },
};

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const THEME_VALUES = THEME_OPTIONS.map((option) => option.value);
const ACCENT_IDS = ACCENTS.map((accent) => accent.id);
const PROFILE_FIELDS = ['name', 'email', 'role', 'timezone'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const NOTIFICATION_OPTIONS = [
  {
    key: 'digest',
    icon: 'mail',
    title: 'Weekly digest',
    description: 'A Monday-morning summary of revenue, customers and pipeline activity.',
  },
  {
    key: 'paymentActivity',
    icon: 'card',
    title: 'Payment activity',
    description: 'Successful charges, failed payments and refunds as they happen.',
  },
  {
    key: 'newCustomers',
    icon: 'customers',
    title: 'New customers',
    description: 'New accounts, trial starts and trials that convert to paid plans.',
  },
  {
    key: 'projectUpdates',
    icon: 'projects',
    title: 'Project updates',
    description: 'Milestones shipped, deadlines moved and work flagged at risk.',
  },
  {
    key: 'productUpdates',
    icon: 'megaphone',
    title: 'Product updates',
    description: 'New features, improvements and occasional release notes from Nexus.',
  },
  {
    key: 'securityAlerts',
    icon: 'shield',
    title: 'Security alerts',
    description: 'New sign-ins and changes to workspace access or billing.',
  },
];

const TIMEZONE_LABELS = new Map(TIMEZONES.map((zone) => [zone.value, zone.label]));

/* --------------------------------------------------------------------------
   Pure helpers
   -------------------------------------------------------------------------- */

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function sanitizeProfile(profile) {
  const source = profile && typeof profile === 'object' ? profile : {};
  return {
    name:
      typeof source.name === 'string' && source.name.trim()
        ? source.name
        : DEFAULT_SETTINGS.profile.name,
    email:
      typeof source.email === 'string' && source.email.trim()
        ? source.email
        : DEFAULT_SETTINGS.profile.email,
    role: ROLES.includes(source.role) ? source.role : DEFAULT_SETTINGS.profile.role,
    timezone: TIMEZONE_LABELS.has(source.timezone)
      ? source.timezone
      : DEFAULT_SETTINGS.profile.timezone,
  };
}

function sanitizeAppearance(appearance) {
  const source = appearance && typeof appearance === 'object' ? appearance : {};
  return {
    accent: ACCENT_IDS.includes(source.accent) ? source.accent : DEFAULT_SETTINGS.appearance.accent,
    reduceMotion:
      typeof source.reduceMotion === 'boolean'
        ? source.reduceMotion
        : DEFAULT_SETTINGS.appearance.reduceMotion,
  };
}

function sanitizeNotifications(notifications) {
  const source = notifications && typeof notifications === 'object' ? notifications : {};
  const result = {};
  Object.keys(DEFAULT_SETTINGS.notifications).forEach((key) => {
    result[key] =
      typeof source[key] === 'boolean' ? source[key] : DEFAULT_SETTINGS.notifications[key];
  });
  return result;
}

function currentSnapshot() {
  const settings = getSettings();
  const theme = getThemePreference();
  return {
    profile: sanitizeProfile(settings.profile),
    appearance: sanitizeAppearance(settings.appearance),
    theme: THEME_VALUES.includes(theme) ? theme : 'system',
    notifications: sanitizeNotifications(settings.notifications),
  };
}

function validateField(key, profile) {
  switch (key) {
    case 'name': {
      const name = profile.name.trim();
      if (!name) return 'Enter your full name.';
      if (name.length < 2) return 'Your name needs at least 2 characters.';
      if (name.length > 60) return 'Keep your name to 60 characters or fewer.';
      return '';
    }
    case 'email': {
      const email = profile.email.trim();
      if (!email) return 'Enter your email address.';
      if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
        return 'Enter a valid email address, like name@company.com.';
      }
      return '';
    }
    case 'role':
      return ROLES.includes(profile.role) ? '' : 'Choose a role from the list.';
    case 'timezone':
      return TIMEZONE_LABELS.has(profile.timezone) ? '' : 'Choose a timezone from the list.';
    default:
      return '';
  }
}

/* --------------------------------------------------------------------------
   Small presentation helpers
   -------------------------------------------------------------------------- */

function createThemePane(mode) {
  return h(
    'span',
    { class: `theme-preview__pane theme-preview__pane--${mode}` },
    h('span', { class: 'theme-preview__sidebar' }),
    h(
      'span',
      { class: 'theme-preview__content' },
      h('span', { class: 'theme-preview__bar' }),
      h(
        'span',
        { class: 'theme-preview__row' },
        h('span', { class: 'theme-preview__tile' }),
        h('span', { class: 'theme-preview__tile' }),
      ),
    ),
  );
}

function createSwitch({ id, labelledBy, describedBy, onChange }) {
  const input = h('input', {
    type: 'checkbox',
    class: 'switch__input',
    id,
    role: 'switch',
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    onchange: (event) => onChange(event.target.checked),
  });

  const element = h(
    'label',
    { class: 'switch' },
    input,
    h('span', { class: 'switch__track', 'aria-hidden': 'true' }, h('span', { class: 'switch__thumb' })),
  );

  return { input, element };
}

function createSettingRow({ icon, title, description, titleId, descriptionId, control }) {
  return h(
    'div',
    { class: 'setting-row' },
    h('span', { class: 'setting-row__icon', 'aria-hidden': 'true' }, createIcon(icon, 'icon')),
    h(
      'div',
      { class: 'setting-row__text' },
      h('span', { class: 'setting-row__title', id: titleId }, title),
      h('span', { class: 'setting-row__desc', id: descriptionId }, description),
    ),
    control,
  );
}

/* --------------------------------------------------------------------------
   Page renderer
   -------------------------------------------------------------------------- */

export function renderSettings({ root, query }) {
  let saved = currentSnapshot();
  let draft = clone(saved);
  let suppressingThemeEvent = false;
  let destroyed = false;
  let highlightTimer = null;

  const touched = { name: false, email: false, role: false, timezone: false };
  const fieldErrors = { name: '', email: '', role: '', timezone: '' };

  const sectionElements = new Map();
  const sectionFlags = {};
  const navButtons = new Map();
  const controls = {};
  const errorNodes = {};
  const themeRadios = [];
  const accentRadios = [];
  const notificationInputs = [];

  let motionInput = null;
  let previewAvatar = null;
  let previewName = null;
  let previewMeta = null;
  let saveStatus = null;
  let saveStatusIcon = null;
  let saveStatusText = null;
  let saveButton = null;
  let savebar = null;
  let discardButton = null;
  let resetButton = null;
  let activeSection = SECTION_IDS[0];
  let navLockUntil = 0;

  /* ---- State helpers ---- */

  function sectionDiff() {
    return {
      profile: !same(draft.profile, saved.profile),
      appearance:
        draft.appearance.accent !== saved.appearance.accent ||
        draft.appearance.reduceMotion !== saved.appearance.reduceMotion ||
        draft.theme !== saved.theme,
      notifications: NOTIFICATION_OPTIONS.some(
        (option) => draft.notifications[option.key] !== saved.notifications[option.key],
      ),
    };
  }

  function isDirty() {
    const diff = sectionDiff();
    return diff.profile || diff.appearance || diff.notifications;
  }

  function focusCurrentSection() {
    const section = sectionElements.get(activeSection) ?? sectionElements.get(SECTION_IDS[0]);
    section?.querySelector('.settings-section__title')?.focus({ preventScroll: true });
  }

  /* ---- Profile fields ---- */

  function renderFieldError(key) {
    const message = validateField(key, draft.profile);
    fieldErrors[key] = message;
    const node = errorNodes[key];
    const control = controls[key];
    if (!node || !control) return;

    node.textContent = message;
    node.hidden = !message;
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  }

  function clearFieldErrors() {
    PROFILE_FIELDS.forEach((key) => {
      touched[key] = false;
      fieldErrors[key] = '';
      if (errorNodes[key]) {
        errorNodes[key].textContent = '';
        errorNodes[key].hidden = true;
      }
      controls[key]?.removeAttribute('aria-invalid');
    });
  }

  function handleFieldInput(key) {
    return (event) => {
      draft.profile[key] = event.target.value;
      syncPreview();
      if (touched[key]) renderFieldError(key);
      syncDirty();
    };
  }

  function handleFieldBlur(key) {
    return () => {
      touched[key] = true;
      renderFieldError(key);
    };
  }

  function createProfileFields() {
    const definitions = [
      {
        key: 'name',
        label: 'Full name',
        control: () =>
          h('input', {
            id: 'settings-name',
            name: 'name',
            type: 'text',
            class: 'input',
            autocomplete: 'name',
            maxlength: '60',
            placeholder: 'Your full name',
            value: draft.profile.name,
            'aria-describedby': 'settings-name-error',
            oninput: handleFieldInput('name'),
            onblur: handleFieldBlur('name'),
          }),
      },
      {
        key: 'email',
        label: 'Email address',
        control: () =>
          h('input', {
            id: 'settings-email',
            name: 'email',
            type: 'email',
            class: 'input',
            autocomplete: 'email',
            inputmode: 'email',
            maxlength: '120',
            spellcheck: 'false',
            placeholder: 'you@company.com',
            value: draft.profile.email,
            'aria-describedby': 'settings-email-error',
            oninput: handleFieldInput('email'),
            onblur: handleFieldBlur('email'),
          }),
      },
      {
        key: 'role',
        label: 'Role',
        control: () =>
          h(
            'select',
            {
              id: 'settings-role',
              name: 'role',
              class: 'select',
              value: draft.profile.role,
              'aria-describedby': 'settings-role-error',
              onchange: handleFieldInput('role'),
              onblur: handleFieldBlur('role'),
            },
            ...ROLES.map((role) => h('option', { value: role }, role)),
          ),
      },
      {
        key: 'timezone',
        label: 'Timezone',
        control: () =>
          h(
            'select',
            {
              id: 'settings-timezone',
              name: 'timezone',
              class: 'select',
              value: draft.profile.timezone,
              'aria-describedby': 'settings-timezone-error',
              onchange: handleFieldInput('timezone'),
              onblur: handleFieldBlur('timezone'),
            },
            ...TIMEZONES.map((zone) => h('option', { value: zone.value }, zone.label)),
          ),
      },
    ];

    return definitions.map(({ key, label, control: makeControl }) => {
      const control = makeControl();
      controls[key] = control;
      const errorNode = h('p', {
        class: 'field__error',
        id: `settings-${key}-error`,
        hidden: true,
      });
      errorNodes[key] = errorNode;

      return h(
        'div',
        { class: 'field' },
        h('label', { class: 'field__label', for: `settings-${key}` }, label),
        control,
        errorNode,
      );
    });
  }

  function createPreview() {
    previewAvatar = createAvatar({
      initials: getInitials(draft.profile.name) || 'S',
      name: draft.profile.name,
      tone: 'violet',
      size: 'lg',
    });
    previewName = h('p', { class: 'profile-preview__name' });
    previewMeta = h('p', { class: 'profile-preview__meta' });

    return h(
      'div',
      { class: 'profile-preview', 'aria-hidden': 'true' },
      previewAvatar,
      h('div', { class: 'profile-preview__text' }, previewName, previewMeta),
      h('span', { class: 'chip profile-preview__chip' }, 'Preview'),
    );
  }

  function syncPreview() {
    if (!previewAvatar) return;
    const name = draft.profile.name.trim();
    previewAvatar.textContent = getInitials(name) || 'S';
    previewName.textContent = name || 'Your name';
    previewName.dataset.placeholder = String(!name);
    const role = ROLES.includes(draft.profile.role) ? draft.profile.role : DEFAULT_SETTINGS.profile.role;
    const timezone = TIMEZONE_LABELS.get(draft.profile.timezone) ?? TIMEZONES[0].label;
    previewMeta.textContent = `${role} · ${timezone}`;
  }

  /* ---- Appearance controls ---- */

  function applyThemePreview() {
    suppressingThemeEvent = true;
    try {
      setThemePreference(draft.theme, { persist: false });
    } finally {
      suppressingThemeEvent = false;
    }
  }

  function selectTheme(value) {
    if (!THEME_VALUES.includes(value) || draft.theme === value) return;
    draft.theme = value;
    applyThemePreview();
    syncAppearanceControls();
    syncDirty();
  }

  function selectAccent(value) {
    if (!ACCENT_IDS.includes(value) || draft.appearance.accent === value) return;
    draft.appearance.accent = value;
    applyAppearance({ appearance: draft.appearance });
    syncAppearanceControls();
    syncDirty();
  }

  function handleMotionChange(checked) {
    draft.appearance.reduceMotion = checked;
    applyAppearance({ appearance: draft.appearance });
    syncDirty();
  }

  function createThemeOption(option) {
    const input = h('input', {
      type: 'radio',
      class: 'sr-only theme-option__input',
      name: 'settings-theme',
      value: option.value,
      onchange: (event) => {
        if (event.target.checked) selectTheme(option.value);
      },
    });
    themeRadios.push(input);

    return h(
      'label',
      { class: 'theme-option', dataset: { selected: 'false' } },
      input,
      h(
        'span',
        { class: 'theme-preview', dataset: { preview: option.value }, 'aria-hidden': 'true' },
        createThemePane('light'),
        createThemePane('dark'),
      ),
      h(
        'span',
        { class: 'theme-option__meta' },
        h('span', { class: 'theme-option__label' }, option.label),
        h(
          'span',
          { class: 'theme-option__check', 'aria-hidden': 'true' },
          createIcon('check', 'icon'),
        ),
      ),
    );
  }

  function createAccentOption(accent) {
    const input = h('input', {
      type: 'radio',
      class: 'sr-only accent-option__input',
      name: 'settings-accent',
      value: accent.id,
      onchange: (event) => {
        if (event.target.checked) selectAccent(accent.id);
      },
    });
    accentRadios.push(input);

    return h(
      'label',
      { class: 'accent-option', dataset: { swatch: accent.id, selected: 'false' } },
      input,
      h('span', { class: 'accent-option__swatch', 'aria-hidden': 'true' }),
      h('span', { class: 'accent-option__label' }, accent.label),
      h(
        'span',
        { class: 'accent-option__check', 'aria-hidden': 'true' },
        createIcon('check', 'icon'),
      ),
    );
  }

  function syncAppearanceControls() {
    themeRadios.forEach((input) => {
      const selected = input.value === draft.theme;
      input.checked = selected;
      const option = input.closest('.theme-option');
      if (option) option.dataset.selected = String(selected);
    });

    accentRadios.forEach((input) => {
      const selected = input.value === draft.appearance.accent;
      input.checked = selected;
      const option = input.closest('.accent-option');
      if (option) option.dataset.selected = String(selected);
    });

    if (motionInput) motionInput.checked = draft.appearance.reduceMotion;
  }

  /* ---- Notifications ---- */

  function handleNotificationChange(key, checked) {
    draft.notifications[key] = checked;
    syncDirty();
  }

  function syncNotificationControls() {
    notificationInputs.forEach(({ key, input }) => {
      input.checked = Boolean(draft.notifications[key]);
    });
  }

  /* ---- Whole form sync ---- */

  function syncProfileControls() {
    controls.name.value = draft.profile.name;
    controls.email.value = draft.profile.email;
    controls.role.value = draft.profile.role;
    controls.timezone.value = draft.profile.timezone;
    syncPreview();
  }

  function syncDirty() {
    const diff = sectionDiff();
    SECTION_IDS.forEach((id) => {
      if (sectionFlags[id]) sectionFlags[id].hidden = !diff[id];
    });

    const dirty = diff.profile || diff.appearance || diff.notifications;
    const state = dirty ? 'dirty' : 'clean';
    savebar.hidden = !dirty;
    if (saveStatus.dataset.state !== state) {
      saveStatus.dataset.state = state;
      saveStatusIcon.replaceChildren(createIcon(dirty ? 'alert' : 'check-circle', 'icon'));
    }
    saveStatusText.textContent = dirty ? 'Unsaved changes' : 'All changes saved';
  }

  function syncAll() {
    clearFieldErrors();
    syncProfileControls();
    syncAppearanceControls();
    syncNotificationControls();
    syncDirty();
  }

  /* ---- Actions ---- */

  function handleSave() {
    PROFILE_FIELDS.forEach((key) => {
      touched[key] = true;
      renderFieldError(key);
    });

    const firstInvalid = PROFILE_FIELDS.find((key) => fieldErrors[key]);
    if (firstInvalid) {
      controls[firstInvalid].focus();
      return;
    }

    const profile = {
      name: draft.profile.name.trim().replace(/\s+/g, ' '),
      email: draft.profile.email.trim(),
      role: draft.profile.role,
      timezone: draft.profile.timezone,
    };

    suppressingThemeEvent = true;
    try {
      const normalized = saveSettings({
        profile,
        appearance: { ...draft.appearance },
        notifications: { ...draft.notifications },
      });
      setThemePreference(draft.theme, { persist: true });
      saved = {
        profile: sanitizeProfile(normalized.profile),
        appearance: sanitizeAppearance(normalized.appearance),
        theme: draft.theme,
        notifications: sanitizeNotifications(normalized.notifications),
      };
    } finally {
      suppressingThemeEvent = false;
    }

    draft = clone(saved);
    syncAll();
    showToast('Settings saved.');
    focusCurrentSection();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!isDirty()) return;
    handleSave();
  }

  function handleDiscard() {
    if (!isDirty()) return;

    draft = clone(saved);
    suppressingThemeEvent = true;
    try {
      setThemePreference(saved.theme, { persist: false });
    } finally {
      suppressingThemeEvent = false;
    }
    applyAppearance({ appearance: saved.appearance });
    syncAll();
    showToast('Unsaved changes discarded.', { type: 'info' });
    focusCurrentSection();
  }

  async function handleReset() {
    const confirmed = await confirmDialog({
      title: 'Reset settings to defaults?',
      message:
        'This restores your profile, appearance and notification preferences to their original demo values. Your workspace data and read notifications stay exactly as they are.',
      confirmLabel: 'Reset to defaults',
      cancelLabel: 'Keep my settings',
      icon: 'reset',
      tone: 'danger',
    });
    if (!confirmed || destroyed) return;

    suppressingThemeEvent = true;
    try {
      resetSettings();
      setThemePreference('system', { persist: true });
    } finally {
      suppressingThemeEvent = false;
    }

    saved = currentSnapshot();
    draft = clone(saved);
    syncAll();
    showToast('Settings restored to defaults.');
    resetButton.focus({ preventScroll: true });
  }

  /* ---- Navigation between sections ---- */

  function setActiveNav(id) {
    activeSection = id;
    navButtons.forEach((button, key) => {
      if (key === id) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }

  function jumpTo(id) {
    const section = sectionElements.get(id);
    if (!section) return;

    setActiveNav(id);
    const hash = buildHash('settings', { section: id });
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash);

    const reduceMotion =
      document.documentElement.dataset.motion === 'reduced' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Keep the clicked item active while the smooth scroll passes through the other sections.
    navLockUntil = Date.now() + (reduceMotion ? 80 : 750);
    const behavior = reduceMotion ? 'auto' : 'smooth';
    if (id === SECTION_IDS[0]) {
      // The first section sits right under the page intro, so "Profile" means the top of the page.
      window.scrollTo({ top: 0, behavior });
    } else {
      section.scrollIntoView({ behavior, block: 'start' });
    }

    sectionElements.forEach((el) => el.classList.remove('is-highlighted'));
    void section.offsetWidth;
    section.classList.add('is-highlighted');
    if (highlightTimer) window.clearTimeout(highlightTimer);
    highlightTimer = window.setTimeout(() => section.classList.remove('is-highlighted'), 1800);

    section.querySelector('.settings-section__title')?.focus({ preventScroll: true });
  }

  function handleScroll() {
    if (destroyed || Date.now() < navLockUntil) return;
    const headerHeight =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 72;
    // A section becomes "current" once its top crosses a reading line a little below the
    // header. Unlike a fixed offset this still works for the short last section, and it
    // keeps the first section active when the page is at the very top.
    const line = headerHeight + Math.max(0, window.innerHeight - headerHeight) * 0.3;
    let current = SECTION_IDS[0];
    SECTION_IDS.forEach((id) => {
      const section = sectionElements.get(id);
      if (section && section.getBoundingClientRect().top <= line) current = id;
    });
    setActiveNav(current);
  }

  /* ---- External theme changes (header toggle, T shortcut, profile menu) ---- */

  function handleThemeEvent(event) {
    if (suppressingThemeEvent || destroyed) return;
    const detail = event.detail;
    if (!detail || detail.persisted !== true) return;
    if (!THEME_VALUES.includes(detail.preference)) return;

    saved.theme = detail.preference;
    draft.theme = detail.preference;
    syncAppearanceControls();
    syncDirty();
  }

  /* ---- Build the section shell ---- */

  function createSection(id) {
    const copy = SECTION_COPY[id];
    const badge = createBadge('Unsaved', 'warning');
    badge.hidden = true;
    sectionFlags[id] = badge;

    const title = h(
      'h2',
      { class: 'settings-section__title', id: `settings-${id}-title`, tabindex: '-1' },
      copy.title,
    );
    const body = h('div', { class: 'settings-section__body' });

    const section = h(
      'section',
      {
        class: 'panel settings-section',
        id: `settings-${id}`,
        dataset: { section: id },
        'aria-labelledby': `settings-${id}-title`,
      },
      h(
        'header',
        { class: 'settings-section__head' },
        h(
          'span',
          {
            class: 'settings-section__icon',
            dataset: { tone: copy.tone },
            'aria-hidden': 'true',
          },
          createIcon(copy.icon, 'icon'),
        ),
        h(
          'div',
          { class: 'settings-section__heading' },
          h('div', { class: 'settings-section__title-row' }, title, badge),
          h('p', { class: 'settings-section__desc' }, copy.description),
        ),
      ),
      body,
    );

    sectionElements.set(id, section);
    return { section, body };
  }

  /* ---- Profile section ---- */

  const profileSection = createSection('profile');
  profileSection.body.append(
    createPreview(),
    h('div', { class: 'form-grid' }, ...createProfileFields()),
  );

  /* ---- Appearance section ---- */

  const appearanceSection = createSection('appearance');

  const motionSwitch = createSwitch({
    id: 'settings-reduce-motion',
    labelledBy: 'settings-motion-title',
    describedBy: 'settings-motion-desc',
    onChange: handleMotionChange,
  });
  motionInput = motionSwitch.input;

  appearanceSection.body.append(
    h(
      'div',
      { class: 'settings-group' },
      h(
        'div',
        { class: 'settings-group__head' },
        h('p', { class: 'settings-group__label', id: 'settings-theme-label' }, 'Theme'),
        h(
          'p',
          { class: 'settings-group__hint', id: 'settings-theme-hint' },
          'Use a fixed light or dark look, or match whatever your device is set to.',
        ),
      ),
      h(
        'div',
        {
          class: 'theme-options',
          role: 'radiogroup',
          'aria-labelledby': 'settings-theme-label',
          'aria-describedby': 'settings-theme-hint',
        },
        ...THEME_OPTIONS.map(createThemeOption),
      ),
    ),
    h(
      'div',
      { class: 'settings-group' },
      h(
        'div',
        { class: 'settings-group__head' },
        h('p', { class: 'settings-group__label', id: 'settings-accent-label' }, 'Accent color'),
        h(
          'p',
          { class: 'settings-group__hint', id: 'settings-accent-hint' },
          'Pick the highlight color for buttons, links and charts.',
        ),
      ),
      h(
        'div',
        {
          class: 'accent-options',
          role: 'radiogroup',
          'aria-labelledby': 'settings-accent-label',
          'aria-describedby': 'settings-accent-hint',
        },
        ...ACCENTS.map(createAccentOption),
      ),
    ),
    h(
      'div',
      { class: 'settings-group' },
      createSettingRow({
        icon: 'zap',
        title: 'Reduce motion',
        description: 'Minimise animations and transitions across the dashboard.',
        titleId: 'settings-motion-title',
        descriptionId: 'settings-motion-desc',
        control: motionSwitch.element,
      }),
    ),
  );

  /* ---- Notifications section ---- */

  const notificationsSection = createSection('notifications');
  notificationsSection.body.append(
    h(
      'div',
      { class: 'setting-list' },
      ...NOTIFICATION_OPTIONS.map((option) => {
        const titleId = `settings-notif-${option.key}-title`;
        const descriptionId = `settings-notif-${option.key}-desc`;
        const toggle = createSwitch({
          id: `settings-notif-${option.key}`,
          labelledBy: titleId,
          describedBy: descriptionId,
          onChange: (checked) => handleNotificationChange(option.key, checked),
        });
        notificationInputs.push({ key: option.key, input: toggle.input });

        return createSettingRow({
          icon: option.icon,
          title: option.title,
          description: option.description,
          titleId,
          descriptionId,
          control: toggle.element,
        });
      }),
    ),
  );

  /* ---- Reset panel ---- */

  resetButton = h(
    'button',
    {
      type: 'button',
      id: 'settings-reset-btn',
      class: 'btn btn--secondary settings-reset__btn',
      onclick: handleReset,
    },
    'Reset to defaults',
  );

  const resetPanel = h(
    'section',
    { class: 'panel settings-reset', 'aria-labelledby': 'settings-reset-title' },
    h(
      'span',
      { class: 'settings-reset__icon', 'aria-hidden': 'true' },
      createIcon('reset', 'icon'),
    ),
    h(
      'div',
      { class: 'settings-reset__text' },
      h('h2', { class: 'settings-reset__title', id: 'settings-reset-title' }, 'Reset to defaults'),
      h(
        'p',
        { class: 'settings-reset__desc' },
        'Restore your profile, appearance and notification preferences to the original demo values. Workspace data and read notifications stay as they are.',
      ),
    ),
    resetButton,
  );

  /* ---- Sticky save bar (only appears while there are unsaved changes) ---- */

  saveStatusIcon = h('span', { class: 'settings-savebar__icon', 'aria-hidden': 'true' });
  saveStatusText = h('span', { class: 'settings-savebar__text' });
  saveStatus = h(
    'p',
    { class: 'settings-savebar__status', role: 'status', 'aria-live': 'polite' },
    saveStatusIcon,
    saveStatusText,
  );

  discardButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--ghost settings-savebar__btn',
      onclick: handleDiscard,
    },
    'Discard',
  );

  saveButton = h(
    'button',
    { type: 'submit', class: 'btn btn--primary settings-savebar__btn' },
    createIcon('check', 'icon'),
    'Save changes',
  );

  savebar = h(
    'div',
    {
      class: 'settings-savebar',
      role: 'region',
      'aria-label': 'Unsaved changes',
      hidden: true,
    },
    saveStatus,
    h('div', { class: 'settings-savebar__actions' }, discardButton, saveButton),
  );

  const form = h(
    'form',
    { class: 'settings-form', novalidate: true, 'aria-label': 'Settings', onsubmit: handleSubmit },
    profileSection.section,
    appearanceSection.section,
    notificationsSection.section,
    resetPanel,
    savebar,
  );

  /* ---- Section nav ---- */

  const navList = h(
    'div',
    { class: 'settings-nav__list' },
    ...SECTION_IDS.map((id) => {
      const button = h(
        'button',
        {
          type: 'button',
          class: 'settings-nav__link',
          dataset: { target: id },
          onclick: () => jumpTo(id),
        },
        createIcon(SECTION_COPY[id].icon, 'icon'),
        h('span', null, SECTION_COPY[id].title),
      );
      navButtons.set(id, button);
      return button;
    }),
  );

  const nav = h(
    'nav',
    { class: 'panel settings-nav', 'aria-label': 'Settings sections' },
    h('p', { class: 'settings-nav__label' }, 'On this page'),
    navList,
    h(
      'p',
      { class: 'settings-nav__note' },
      createIcon('shield', 'icon'),
      h('span', null, 'Saved to this browser. Nothing leaves this device.'),
    ),
  );

  root.append(
    createPageIntro({
      description:
        'Manage your profile, how Nexus looks and which updates reach you. Changes are saved to this browser.',
    }),
    h('div', { class: 'settings-layout' }, nav, form),
  );

  syncAll();
  setActiveNav(SECTION_IDS.includes(query.section) ? query.section : 'profile');

  document.addEventListener(THEME_EVENT, handleThemeEvent);
  window.addEventListener('scroll', handleScroll, { passive: true });

  return function cleanup() {
    destroyed = true;
    document.removeEventListener(THEME_EVENT, handleThemeEvent);
    window.removeEventListener('scroll', handleScroll);
    if (highlightTimer) window.clearTimeout(highlightTimer);

    // Leaving the page should never keep a theme or accent the user previewed but did not save.
    if (getThemePreference() !== saved.theme) {
      suppressingThemeEvent = true;
      try {
        setThemePreference(saved.theme, { persist: false });
      } finally {
        suppressingThemeEvent = false;
      }
    }
    applyAppearance({ appearance: saved.appearance });
  };
}
