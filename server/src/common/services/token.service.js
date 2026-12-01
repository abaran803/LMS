/**
 * JWT access and refresh tokens (§14.2).
 *
 * Access and refresh tokens use different secrets and carry a `type` claim that is checked on
 * verify, so one can never be used as the other. The algorithm and issuer are pinned on both
 * sign and verify. Verification failures become 401 `ApiError`s: `TOKEN_EXPIRED` for an expired
 * token, `TOKEN_INVALID` for anything else.
 */
import jwt from 'jsonwebtoken';

import {
  ACCOUNT_TYPE_VALUES,
  AUTH_MESSAGES,
  BEARER_SCHEME,
  ERROR_CODES,
  JWT_ALGORITHM,
  SERVICE_NAME,
  TOKEN_TYPES,
} from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import config from '#config/index.js';

/** `jsonwebtoken` error thrown when `exp` is in the past. Matched by name, like Prisma errors. */
const TOKEN_EXPIRED_ERROR = 'TokenExpiredError';

/**
 * @typedef {object} TokenServiceOptions
 * @property {string} [accessSecret]
 * @property {number} [accessExpiresIn] Seconds.
 * @property {string} [refreshSecret]
 * @property {number} [refreshExpiresIn] Seconds.
 * @property {string} [issuer]
 */

/**
 * @typedef {object} AuthTokens
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {string} tokenType Always `Bearer`.
 * @property {number} expiresIn Access token lifetime in seconds.
 */

/** @typedef {{ id: string, accountType: string }} TokenSubject */

export class TokenService {
  #accessSecret;
  #accessExpiresIn;
  #refreshSecret;
  #refreshExpiresIn;
  #issuer;

  /** @param {TokenServiceOptions} [options] Defaults come from `config.auth`. */
  constructor({
    accessSecret = config.auth.accessSecret,
    accessExpiresIn = config.auth.accessExpiresIn,
    refreshSecret = config.auth.refreshSecret,
    refreshExpiresIn = config.auth.refreshExpiresIn,
    issuer = SERVICE_NAME,
  } = {}) {
    this.#accessSecret = accessSecret;
    this.#accessExpiresIn = accessExpiresIn;
    this.#refreshSecret = refreshSecret;
    this.#refreshExpiresIn = refreshExpiresIn;
    this.#issuer = issuer;
  }

  /**
   * @param {TokenSubject} user
   * @returns {string}
   */
  signAccessToken(user) {
    return this.#sign(
      { type: TOKEN_TYPES.ACCESS, accountType: user.accountType },
      user.id,
      this.#accessSecret,
      this.#accessExpiresIn,
    );
  }

  /**
   * The refresh token carries no account type: whoever refreshes must re-read the user, so a
   * changed or deactivated account takes effect on the next refresh.
   * @param {{ id: string }} user
   * @returns {string}
   */
  signRefreshToken(user) {
    return this.#sign(
      { type: TOKEN_TYPES.REFRESH },
      user.id,
      this.#refreshSecret,
      this.#refreshExpiresIn,
    );
  }

  /**
   * @param {TokenSubject} user
   * @returns {AuthTokens}
   */
  generateAuthTokens(user) {
    return {
      accessToken: this.signAccessToken(user),
      refreshToken: this.signRefreshToken(user),
      tokenType: BEARER_SCHEME,
      expiresIn: this.#accessExpiresIn,
    };
  }

  /**
   * @param {string} token
   * @returns {TokenSubject}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`.
   */
  verifyAccessToken(token) {
    const payload = this.#verify(token, this.#accessSecret, TOKEN_TYPES.ACCESS);
    if (!ACCOUNT_TYPE_VALUES.includes(payload.accountType)) throw invalidToken();
    return { id: payload.sub, accountType: payload.accountType };
  }

  /**
   * @param {string} token
   * @returns {{ id: string }}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`.
   */
  verifyRefreshToken(token) {
    const payload = this.#verify(token, this.#refreshSecret, TOKEN_TYPES.REFRESH);
    return { id: payload.sub };
  }

  #sign(claims, subject, secret, expiresIn) {
    return jwt.sign(claims, secret, {
      subject,
      expiresIn,
      issuer: this.#issuer,
      algorithm: JWT_ALGORITHM,
    });
  }

  #verify(token, secret, expectedType) {
    let payload;
    try {
      payload = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM], issuer: this.#issuer });
    } catch (err) {
      // Translate, not just rethrow: every jwt failure must be a 401, never a 500.
      if (err?.name === TOKEN_EXPIRED_ERROR) {
        throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_EXPIRED, ERROR_CODES.TOKEN_EXPIRED);
      }
      throw invalidToken();
    }

    if (typeof payload !== 'object' || payload.type !== expectedType || !payload.sub) {
      throw invalidToken();
    }
    return payload;
  }
}

function invalidToken() {
  return ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
}

export default new TokenService();
