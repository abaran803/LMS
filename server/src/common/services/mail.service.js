/**
 * Outgoing email (provider-agnostic).
 *
 * `MailService` fills in the sender and hands the message to a `MailProvider`, chosen by
 * `MAIL_PROVIDER` (see `mailProviders/index.js`). Callers build the content (subject, text, html)
 * and never know which provider delivers it.
 *
 * There is no queue yet (SETUP_REMAINING step 19), so a send runs in the request process. Use
 * `trySend` for mail that must not fail or slow down the request (it never rejects and can be
 * started without awaiting it); use `send` when the caller has to know it was accepted.
 */
import { MAIL_PROVIDERS } from '#common/constants/index.js';
import sharedLogger from '#common/utils/logger.js';
import config from '#config/index.js';

import { createMailProvider } from './mailProviders/index.js';

/**
 * @typedef {object} MailMessage What callers pass. `from` defaults to `MAIL_FROM`.
 * @property {string} to One recipient address.
 * @property {string} subject
 * @property {string} text Plain-text body (always sent, for clients that don't render HTML).
 * @property {string} [html]
 * @property {string} [replyTo]
 * @property {string} [from]
 */

/** @typedef {MailMessage & { from: string }} OutgoingMail What a provider receives. */

/**
 * @typedef {object} MailProvider
 * @property {string} name A `MAIL_PROVIDERS` value, for logs.
 * @property {(message: OutgoingMail) => Promise<{ id: string }>} send Throws when the provider
 *   doesn't accept the message.
 */

export class MailService {
  #provider;
  #from;
  #logger;

  /**
   * @param {{ provider?: MailProvider, from?: string, logger?: import('pino').Logger }} [options]
   *   Defaults come from `config.mail`.
   */
  constructor({
    logger = sharedLogger,
    provider = createMailProvider(config.mail, {
      logger,
      isDevelopment: config.env === 'development',
    }),
    from = config.mail.from,
  } = {}) {
    this.#provider = provider;
    this.#from = from;
    this.#logger = logger;

    if (config.isProduction && provider.name === MAIL_PROVIDERS.LOG) {
      logger.warn('MAIL_PROVIDER=log in production: emails are logged, not sent');
    }
  }

  /** The active provider's name. */
  get providerName() {
    return this.#provider.name;
  }

  /**
   * Sends one email.
   * @param {MailMessage} message
   * @returns {Promise<{ id: string }>} The provider's message id.
   * @throws {Error} When the provider rejects the message or can't be reached.
   */
  send(message) {
    return this.#provider.send({ ...message, from: message.from ?? this.#from });
  }

  /**
   * Like `send`, but never rejects: a failure is logged (with `context`, never the body, which
   * may hold one-time links) and reported as `false`. Safe to start without awaiting.
   * @param {MailMessage} message
   * @param {Record<string, unknown>} [context] Extra log fields, e.g. `{ userId, kind }`.
   * @returns {Promise<boolean>} Whether the provider accepted the message.
   */
  async trySend(message, context = {}) {
    try {
      const { id } = await this.send(message);
      this.#logger.info({ ...context, provider: this.#provider.name, mailId: id }, 'Email sent');
      return true;
    } catch (err) {
      // Recover, don't rethrow: the caller already finished its work and the user can ask again.
      this.#logger.error({ ...context, provider: this.#provider.name, err }, 'Email not sent');
      return false;
    }
  }
}

export default new MailService();
