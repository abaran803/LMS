/**
 * Content of the auth emails (pure functions). Each builder returns `{ subject, text, html }` for
 * `MailService`; the caller adds the recipient. Every user-supplied value is HTML-escaped.
 */

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

const HTML_ESCAPES = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
});

/** @param {string} value */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * `24 hours`, `1 hour`, `30 minutes`.
 * @param {number} ms
 */
function formatDuration(ms) {
  if (ms % HOUR_MS === 0) {
    const hours = ms / HOUR_MS;
    return `${hours} hour${hours === 1 ? '' : 's'}`;
  }
  const minutes = Math.round(ms / MINUTE_MS);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}

/**
 * One call to action, as plain text and simple HTML.
 * @param {{ subject: string, name: string, intro: string, action: string, link: string,
 *   outro: string }} parts
 */
function buildLinkEmail({ subject, name, intro, action, link, outro }) {
  const text = [`Hi ${name},`, '', intro, '', `${action}: ${link}`, '', outro].join('\n');

  const safeLink = escapeHtml(link);
  const html = [
    `<p>Hi ${escapeHtml(name)},</p>`,
    `<p>${escapeHtml(intro)}</p>`,
    `<p><a href="${safeLink}">${escapeHtml(action)}</a></p>`,
    `<p>If the button doesn't work, open this link:<br>${safeLink}</p>`,
    `<p>${escapeHtml(outro)}</p>`,
  ].join('\n');

  return { subject, text, html };
}

/**
 * @param {{ name: string, link: string, ttlMs: number }} params
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildVerificationEmail({ name, link, ttlMs }) {
  return buildLinkEmail({
    subject: 'Verify your email address',
    name,
    intro: `Confirm this email address to finish setting up your account. The link works for ${formatDuration(ttlMs)}.`,
    action: 'Verify email',
    link,
    outro: "If you didn't create an account, you can ignore this email.",
  });
}

/**
 * @param {{ name: string, link: string, ttlMs: number }} params
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildPasswordResetEmail({ name, link, ttlMs }) {
  return buildLinkEmail({
    subject: 'Reset your password',
    name,
    intro: `Someone asked to reset the password of your account. The link works for ${formatDuration(ttlMs)} and only once.`,
    action: 'Reset password',
    link,
    outro:
      "If you didn't ask for this, ignore this email: your password stays the same. Resetting it signs you out everywhere.",
  });
}
