import {
  DEFAULT_SETTINGS,
  ROLES,
  TIMEZONES,
  notifications as seedNotifications,
} from '../js/data.js';

export const ACCENT_IDS = ['iris', 'teal', 'blue', 'rose'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_SET = new Set(ROLES);
const TIMEZONE_SET = new Set(TIMEZONES.map((zone) => zone.value));
const NOTIFICATION_KEYS = Object.keys(DEFAULT_SETTINGS.notifications);
const NOTIFICATION_IDS = new Set(seedNotifications.map((item) => item.id));

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates a full settings payload from the client. Returns the cleaned
 * value (trimmed name, known keys only) or a map of field errors.
 */
export function validateSettings(input) {
  if (!isPlainObject(input)) {
    return { ok: false, fields: { settings: 'Send profile, appearance and notifications objects.' } };
  }

  const fields = {};
  const profile = isPlainObject(input.profile) ? input.profile : {};
  const appearance = isPlainObject(input.appearance) ? input.appearance : {};
  const notifications = isPlainObject(input.notifications) ? input.notifications : {};

  const name = typeof profile.name === 'string' ? profile.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 60) {
    fields['profile.name'] = 'Name must be between 2 and 60 characters.';
  }

  const email = typeof profile.email === 'string' ? profile.email.trim() : '';
  if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
    fields['profile.email'] = 'Enter a valid email address.';
  }

  if (!ROLE_SET.has(profile.role)) fields['profile.role'] = 'Choose a supported role.';
  if (!TIMEZONE_SET.has(profile.timezone)) fields['profile.timezone'] = 'Choose a supported timezone.';
  if (!ACCENT_IDS.includes(appearance.accent)) {
    fields['appearance.accent'] = 'Choose iris, teal, blue or rose.';
  }
  if (typeof appearance.reduceMotion !== 'boolean') {
    fields['appearance.reduceMotion'] = 'Must be true or false.';
  }

  const cleanNotifications = {};
  NOTIFICATION_KEYS.forEach((key) => {
    if (typeof notifications[key] !== 'boolean') {
      fields[`notifications.${key}`] = 'Must be true or false.';
    } else {
      cleanNotifications[key] = notifications[key];
    }
  });

  if (Object.keys(fields).length > 0) return { ok: false, fields };

  return {
    ok: true,
    value: {
      profile: { name, email, role: profile.role, timezone: profile.timezone },
      appearance: { accent: appearance.accent, reduceMotion: appearance.reduceMotion },
      notifications: cleanNotifications,
    },
  };
}

/** Read receipts are validated against the seeded notifications. */
export function validateReadNotifications(input) {
  if (!Array.isArray(input)) {
    return { ok: false, fields: { read: 'Send an array of notification ids.' } };
  }
  if (input.length > NOTIFICATION_IDS.size) {
    return { ok: false, fields: { read: 'Too many notification ids.' } };
  }
  const unknown = input.some((id) => typeof id !== 'string' || !NOTIFICATION_IDS.has(id));
  if (unknown) {
    return { ok: false, fields: { read: 'One or more notification ids are unknown.' } };
  }
  return { ok: true, value: [...new Set(input)] };
}
