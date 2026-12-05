import { randomUUID } from 'node:crypto';

import { MAIL_PROVIDERS } from '#common/constants/index.js';

/** Prefix of the ids this provider returns, so they can't be mistaken for a real provider's. */
const LOG_MESSAGE_ID_PREFIX = 'log-';

/**
 * Doesn't send anything: writes the email to the logger. The default in development and tests,
 * so the app runs without a mail account; the links in the logged text can be opened by hand.
 *
 * Outside development the body is left out of the log line, because emails carry one-time links
 * (password reset, email verification) that must never end up in shared logs.
 */
export default class LogMailProvider {
  name = MAIL_PROVIDERS.LOG;

  #logger;
  #includeBody;

  /**
   * @param {{ logger: import('pino').Logger, includeBody: boolean }} options
   */
  constructor({ logger, includeBody }) {
    this.#logger = logger;
    this.#includeBody = includeBody;
  }

  /**
   * @param {import('../mail.service.js').OutgoingMail} message
   * @returns {Promise<{ id: string }>}
   */
  async send({ from, to, subject, text }) {
    const id = `${LOG_MESSAGE_ID_PREFIX}${randomUUID()}`;
    const mail = { id, from, to, subject };
    if (this.#includeBody) mail.text = text;

    this.#logger.info({ mail }, 'Email not sent (MAIL_PROVIDER=log)');
    return { id };
  }
}
