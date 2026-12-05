/**
 * JWT access and refresh tokens (§14.2).
 *
 * Access and refresh tokens use different secrets and carry a `type` claim that is checked on
 * verify, so one can never be used as the other. The algorithm and issuer are pinned on both
 * sign and verify. Verification failures become 401 `ApiError`s: `TOKEN_EXPIRED` for an expired
 * token, `TOKEN_INVALID` for anything else.
 *
 * Every refresh token gets a random `jti`, so two tokens signed for the same user in the same
 * second still differ (their hashes are unique in `refresh_tokens`). Access tokens carry the
 * session (refresh token family) they were issued with as `sid`, and whether the account's email
 * was verified when they were signed as `ev`.
 *
 * It also makes the opaque one-time tokens sent in email links (`generateOneTimeToken`), which
 * are stored hashed like refresh tokens.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';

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

/** Digest of stored tokens. Tokens are long and random, so a fast hash is enough. */
const TOKEN_HASH_ALGORITHM = 'sha256';

/** 256 bits of randomness per one-time token, encoded as 43 base64url characters. */
const ONE_TIME_TOKEN_BYTES = 32;
const ONE_TIME_TOKEN_ENCODING = 'base64url';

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

/**
 * @typedef {{ id: string, accountType: string, emailVerifiedAt?: Date | null }} TokenSubject
 *   A user as the repositories return it.
 */

/**
 * @typedef {object} AccessTokenPayload
 * @property {string} id User id.
 * @property {string} accountType
 * @property {string | null} sessionId Refresh token family, `null` for a token without `sid`.
 * @property {boolean} emailVerified The `ev` claim. A token without it (signed before the claim
 *   existed) counts as unverified; a refresh issues a correct one.
 */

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

  /** Refresh token lifetime in seconds. */
  get refreshExpiresIn() {
    return this.#refreshExpiresIn;
  }

  /**
   * @param {TokenSubject} user
   * @param {string} [sessionId] Refresh token family, sent as the `sid` claim.
   * @returns {string}
   */
  signAccessToken(user, sessionId) {
    const claims = {
      type: TOKEN_TYPES.ACCESS,
      accountType: user.accountType,
      ev: Boolean(user.emailVerifiedAt),
    };
    if (sessionId) claims.sid = sessionId;
    return this.#sign(claims, user.id, this.#accessSecret, this.#accessExpiresIn);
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
      randomUUID(),
    );
  }

  /**
   * @param {TokenSubject} user
   * @param {string} sessionId Refresh token family the pair belongs to.
   * @returns {AuthTokens}
   */
  generateAuthTokens(user, sessionId) {
    return {
      accessToken: this.signAccessToken(user, sessionId),
      refreshToken: this.signRefreshToken(user),
      tokenType: BEARER_SCHEME,
      expiresIn: this.#accessExpiresIn,
    };
  }

  /**
   * @param {string} token
   * @returns {AccessTokenPayload}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`.
   */
  verifyAccessToken(token) {
    const payload = this.#verify(token, this.#accessSecret, TOKEN_TYPES.ACCESS);
    if (!ACCOUNT_TYPE_VALUES.includes(payload.accountType)) throw invalidToken();
    if (payload.sid !== undefined && typeof payload.sid !== 'string') throw invalidToken();
    if (payload.ev !== undefined && typeof payload.ev !== 'boolean') throw invalidToken();
    return {
      id: payload.sub,
      accountType: payload.accountType,
      sessionId: payload.sid ?? null,
      emailVerified: payload.ev === true,
    };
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

  /**
   * A random opaque token for an email link (verification, password reset). Store only its
   * `hashToken`.
   * @returns {string} 43 base64url characters.
   */
  generateOneTimeToken() {
    return randomBytes(ONE_TIME_TOKEN_BYTES).toString(ONE_TIME_TOKEN_ENCODING);
  }

  /**
   * Digest stored in `refresh_tokens.token_hash` and `account_tokens.token_hash`, so a leaked
   * table can't be replayed.
   * @param {string} token
   * @returns {string} 64 hex characters.
   */
  hashToken(token) {
    return createHash(TOKEN_HASH_ALGORITHM).update(token).digest('hex');
  }

  #sign(claims, subject, secret, expiresIn, jwtid) {
    return jwt.sign(claims, secret, {
      subject,
      expiresIn,
      issuer: this.#issuer,
      algorithm: JWT_ALGORITHM,
      ...(jwtid && { jwtid }),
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
