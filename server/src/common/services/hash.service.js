/**
 * Password hashing (§14.2), wrapping `bcryptjs` (pure JS: native `bcrypt` is blocked by the npm
 * install-script policy, §3).
 *
 * bcrypt only uses the first 72 bytes of its input, so password schemas cap the length (see
 * `user.validation.js`); longer input would be silently truncated here.
 */
import bcrypt from 'bcryptjs';

import config from '#config/index.js';

export class HashService {
  #saltRounds;

  /** @param {{ saltRounds?: number }} [options] Defaults to `BCRYPT_SALT_ROUNDS`. */
  constructor({ saltRounds = config.auth.bcryptSaltRounds } = {}) {
    this.#saltRounds = saltRounds;
  }

  /**
   * @param {string} plain
   * @returns {Promise<string>} The bcrypt hash (salt and cost included).
   */
  hash(plain) {
    return bcrypt.hash(plain, this.#saltRounds);
  }

  /**
   * Constant-time comparison of a password against a stored hash.
   * @param {string} plain
   * @param {string} hash
   * @returns {Promise<boolean>}
   */
  compare(plain, hash) {
    return bcrypt.compare(plain, hash);
  }
}

export default new HashService();
