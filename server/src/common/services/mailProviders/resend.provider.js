import { MAIL_PROVIDERS, MAIL_SEND_TIMEOUT_MS, RESEND_API_URL } from '#common/constants/index.js';

/** How much of an error response body is kept in the thrown error (enough for Resend's JSON). */
const ERROR_BODY_MAX_LENGTH = 500;

/**
 * Sends through the Resend HTTP API (https://resend.com/docs/api-reference/emails/send-email)
 * with the built-in `fetch`, so no SDK is installed. The `from` domain must be verified in
 * Resend.
 */
export default class ResendMailProvider {
  name = MAIL_PROVIDERS.RESEND;

  #apiKey;
  #timeoutMs;
  #fetch;

  /**
   * @param {{ apiKey: string, timeoutMs?: number, fetch?: typeof globalThis.fetch }} options
   *   `fetch` can be replaced in tests.
   */
  // `fetch` is unflagged since Node 18 and only labelled experimental before 21; `engines` still
  // allows 20.11, but the project runs on 24 (`.nvmrc`).
  // eslint-disable-next-line n/no-unsupported-features/node-builtins
  constructor({ apiKey, timeoutMs = MAIL_SEND_TIMEOUT_MS, fetch = globalThis.fetch }) {
    if (!apiKey) throw new TypeError('ResendMailProvider: apiKey is required');
    this.#apiKey = apiKey;
    this.#timeoutMs = timeoutMs;
    this.#fetch = fetch;
  }

  /**
   * @param {import('../mail.service.js').OutgoingMail} message
   * @returns {Promise<{ id: string }>}
   * @throws {Error} On a non-2xx response, a network error or a timeout.
   */
  async send({ from, to, subject, text, html, replyTo }) {
    const response = await this.#fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html, reply_to: replyTo }),
      signal: AbortSignal.timeout(this.#timeoutMs),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(
        `Resend responded ${response.status}: ${body.slice(0, ERROR_BODY_MAX_LENGTH)}`,
      );
    }

    const { id } = await response.json();
    return { id };
  }
}
