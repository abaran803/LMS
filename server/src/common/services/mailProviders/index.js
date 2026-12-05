/**
 * Mail provider factory. `MailService` only talks to the `MailProvider` interface (see
 * `mail.service.js`), so switching provider is: add a class here with
 * `send(message) → Promise<{ id }>`, add its value to `MAIL_PROVIDERS`, its settings to the config
 * schema, and a `case` below. Nothing that sends email changes.
 */
import { MAIL_PROVIDERS } from '#common/constants/index.js';

import LogMailProvider from './log.provider.js';
import ResendMailProvider from './resend.provider.js';

/**
 * @param {{ provider: string, resendApiKey?: string }} mailConfig `config.mail`.
 * @param {{ logger: import('pino').Logger, isDevelopment: boolean }} options
 * @returns {import('../mail.service.js').MailProvider}
 */
export function createMailProvider(mailConfig, { logger, isDevelopment }) {
  switch (mailConfig.provider) {
    case MAIL_PROVIDERS.RESEND:
      return new ResendMailProvider({ apiKey: mailConfig.resendApiKey });
    case MAIL_PROVIDERS.LOG:
      return new LogMailProvider({ logger, includeBody: isDevelopment });
    default:
      throw new TypeError(`Unknown mail provider "${mailConfig.provider}"`);
  }
}
