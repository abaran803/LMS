/**
 * Mail delivery constants shared by `MailService`, its providers and the config schema.
 */

/**
 * Values of `MAIL_PROVIDER`. Each one has a class in `common/services/mailProviders/`.
 * - `log`: writes the email to the logger instead of sending it (dev and tests).
 * - `resend`: Resend HTTP API (https://resend.com).
 */
export const MAIL_PROVIDERS = Object.freeze({
  LOG: 'log',
  RESEND: 'resend',
});

export const MAIL_PROVIDER_VALUES = Object.freeze(Object.values(MAIL_PROVIDERS));

/** Resend's send-email endpoint. */
export const RESEND_API_URL = 'https://api.resend.com/emails';

/** A provider call that takes longer than this is aborted and counts as failed. */
export const MAIL_SEND_TIMEOUT_MS = 10_000;
