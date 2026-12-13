// Date formatting with `Intl`, in the browser's locale and time zone. The API sends dates as
// ISO 8601 strings; every function also takes a `Date` or a timestamp. A missing or invalid
// value formats as an empty string.

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const relativeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

// Largest unit first: a difference is shown in the first unit it reaches.
const RELATIVE_UNITS = [
  ['year', YEAR],
  ['month', MONTH],
  ['week', WEEK],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
  ['second', SECOND],
];

/** A valid `Date` from an ISO string, `Date` or timestamp, or `null`. */
export const toDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** `10 Dec 2026` (the exact form follows the locale). */
export const formatDate = (value) => {
  const date = toDate(value);
  return date ? dateFormat.format(date) : '';
};

/** `10 Dec 2026, 14:05` (the exact form follows the locale). */
export const formatDateTime = (value) => {
  const date = toDate(value);
  return date ? dateTimeFormat.format(date) : '';
};

/** Relative to now: `in 3 days`, `yesterday`, `5 minutes ago`, `now`. */
export const formatRelative = (value, now = Date.now()) => {
  const date = toDate(value);
  if (!date) return '';

  const diff = date.getTime() - now;
  const [unit, size] = RELATIVE_UNITS.find(([, ms]) => Math.abs(diff) >= ms) ?? ['second', SECOND];
  return relativeFormat.format(Math.round(diff / size), unit);
};
