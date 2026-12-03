import { randomUUID } from 'node:crypto';

import { ACCOUNT_TYPES, AUTH_MESSAGES, ERROR_CODES } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import logger from '#common/utils/logger.js';

import { AUTH_MODULE_MESSAGES } from './auth.constants.js';

/** @typedef {import('#common/services/token.service.js').AuthTokens} AuthTokens */

/**
 * Registration, login, token refresh, logout and password change (§14.2). Accounts are created
 * and read through the `user` module's service and repository; this service adds the credential
 * checks and the refresh token sessions.
 *
 * Sessions: every login (or registration) starts a refresh token family, whose id is also the
 * `sid` of the access tokens issued with it. Only the SHA-256 hash of a refresh token is stored.
 * Each refresh revokes the presented token and issues its successor in the same family. A
 * revoked token presented again means it was copied, so the whole family is revoked and the
 * session must log in again. Access tokens stay stateless: one already issued keeps working until
 * it expires (`JWT_ACCESS_EXPIRES_IN`).
 */
export default class AuthService {
  /** @type {Promise<string> | null} */
  #dummyHash = null;

  /**
   * @param {{
   *   userService: import('#modules/user/user.service.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   refreshTokenRepository: import('./refreshToken.repository.js').default,
   *   hashService: import('#common/services/hash.service.js').HashService,
   *   tokenService: import('#common/services/token.service.js').TokenService,
   *   database: import('#database/index.js').Database,
   * }} deps
   */
  constructor({
    userService,
    userRepository,
    refreshTokenRepository,
    hashService,
    tokenService,
    database,
  }) {
    this.userService = userService;
    this.userRepository = userRepository;
    this.refreshTokenRepository = refreshTokenRepository;
    this.hashService = hashService;
    this.tokenService = tokenService;
    this.database = database;
  }

  /**
   * Creates a `user` account, whatever the caller sent, and signs it in.
   * @param {{ email: string, password: string, name: string }} data Validated `registerBody`.
   * @returns {Promise<{ user: object, tokens: AuthTokens }>}
   * @throws {ApiError} 409 when the email is taken.
   */
  async register({ email, password, name }) {
    const user = await this.userService.create({
      email,
      password,
      name,
      accountType: ACCOUNT_TYPES.USER,
    });
    return { user, tokens: await this.#issueTokens(user, randomUUID()) };
  }

  /**
   * Checks the credentials and signs the user in. A bcrypt compare runs even when the email is
   * unknown, against a dummy hash, so response time doesn't reveal which emails are registered.
   * @param {{ email: string, password: string }} credentials Validated `loginBody`.
   * @returns {Promise<{ user: object, tokens: AuthTokens }>}
   * @throws {ApiError} 401 `INVALID_CREDENTIALS`, 403 when the account is inactive.
   */
  async login({ email, password }) {
    const account = await this.userRepository.findByEmailWithPassword(email);
    const hash = account?.passwordHash ?? (await this.#getDummyHash());
    const isMatch = await this.hashService.compare(password, hash);

    if (!account || !isMatch) throw invalidCredentials();
    // Only after the password matched, so this doesn't tell a guesser the account exists.
    if (!account.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    // `null` if the account was deleted between the read and now.
    const user = await this.userRepository.touchLastLogin(account.id);
    if (!user) throw invalidCredentials();

    return { user, tokens: await this.#issueTokens(user, randomUUID()) };
  }

  /**
   * Rotates the refresh token: the presented one is revoked and a new pair is issued in the same
   * family. The user is read again, so a deleted, deactivated or changed account takes effect
   * here (the refresh token carries only the id).
   *
   * A token that is unknown, belongs to someone else or was already revoked gets the same 401
   * `TOKEN_INVALID`. An already revoked one also revokes its whole family (reuse detection). Two
   * concurrent refreshes with the same token count as reuse too: only one can revoke it.
   * @param {{ refreshToken: string }} body Validated `refreshBody`.
   * @returns {Promise<{ tokens: AuthTokens }>}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`, 403 when the account is inactive.
   */
  async refresh({ refreshToken }) {
    const stored = await this.#findStoredToken(refreshToken);
    if (!stored) throw invalidToken();
    if (stored.revokedAt) return this.#rejectReuse(stored);

    const user = await this.userRepository.findById(stored.userId);
    if (!user) throw invalidToken();
    if (!user.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    const tokens = await this.database.transaction(async (tx) => {
      // Conditional revoke: `false` means a concurrent request rotated this token first.
      const isRotated = await this.refreshTokenRepository.revokeIfActive(stored.id, tx);
      return isRotated ? this.#issueTokens(user, stored.familyId, tx) : null;
    });
    if (!tokens) return this.#rejectReuse(stored);

    return { tokens };
  }

  /**
   * Ends the session of the given refresh token: its whole family is revoked, so the tokens
   * issued before it can't be used either. Idempotent: an unknown or already revoked token is
   * not an error. The access token in use stays valid until it expires.
   * @param {{ refreshToken: string }} body Validated `refreshBody`.
   * @returns {Promise<void>}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID` when the JWT itself doesn't verify.
   */
  async logout({ refreshToken }) {
    const stored = await this.#findStoredToken(refreshToken);
    if (stored) await this.refreshTokenRepository.revokeFamily(stored.familyId);
  }

  /**
   * Changes the signed-in user's password after checking the current one, and revokes the
   * refresh tokens of every other session (the one in the access token's `sid` is kept). A wrong
   * current password is a 400, not a 401, so clients don't mistake it for an expired session.
   * Access tokens already issued stay valid until they expire.
   * @param {{ id: string, sessionId: string | null }} authUser `req.user`. Without a `sessionId`,
   *   every session is revoked.
   * @param {{ currentPassword: string, newPassword: string }} body Validated `changePasswordBody`.
   * @returns {Promise<void>}
   * @throws {ApiError} 400 wrong current password, 401 account gone, 403 inactive account.
   */
  async changePassword({ id: userId, sessionId }, { currentPassword, newPassword }) {
    const account = await this.userRepository.findByIdWithPassword(userId);
    // The access token outlived the account (deleted after it was issued).
    if (!account) throw invalidToken();
    if (!account.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    const isMatch = await this.hashService.compare(currentPassword, account.passwordHash);
    if (!isMatch) throw ApiError.badRequest(AUTH_MODULE_MESSAGES.INCORRECT_CURRENT_PASSWORD);

    const passwordHash = await this.hashService.hash(newPassword);
    await this.database.transaction(async (tx) => {
      const user = await this.userRepository.updatePassword(userId, passwordHash, tx);
      if (!user) throw invalidToken();
      await this.refreshTokenRepository.revokeAllForUser(userId, { exceptFamilyId: sessionId }, tx);
    });
  }

  /**
   * Signs a token pair for the session `familyId` and stores the hash of its refresh token.
   * @param {import('#common/services/token.service.js').TokenSubject} user
   * @param {string} familyId The session: a new id on login, the existing one on refresh.
   * @param {import('#src/generated/prisma/index.js').Prisma.TransactionClient} [tx]
   * @returns {Promise<AuthTokens>}
   */
  async #issueTokens(user, familyId, tx) {
    const tokens = this.tokenService.generateAuthTokens(user, familyId);
    await this.refreshTokenRepository.create(
      {
        userId: user.id,
        familyId,
        tokenHash: this.tokenService.hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + this.tokenService.refreshExpiresIn * 1000),
      },
      tx,
    );
    return tokens;
  }

  /**
   * Verifies the JWT, then looks up its stored row. `null` when it isn't stored or belongs to a
   * different user than its `sub` (never expected, but the row is the source of truth).
   * @param {string} refreshToken
   * @returns {Promise<object | null>}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`.
   */
  async #findStoredToken(refreshToken) {
    const { id: userId } = this.tokenService.verifyRefreshToken(refreshToken);
    const stored = await this.refreshTokenRepository.findByTokenHash(
      this.tokenService.hashToken(refreshToken),
    );
    return stored?.userId === userId ? stored : null;
  }

  /**
   * A revoked refresh token was presented again: revoke its family and reject the request.
   * @param {{ userId: string, familyId: string }} stored
   * @returns {Promise<never>}
   */
  async #rejectReuse({ userId, familyId }) {
    const revoked = await this.refreshTokenRepository.revokeFamily(familyId);
    logger.warn({ userId, familyId, revoked }, AUTH_MODULE_MESSAGES.REFRESH_TOKEN_REUSED);
    throw invalidToken();
  }

  /**
   * A hash of a random value with the same cost as real ones, computed once on first use. A
   * failed attempt is not cached, so the next login retries.
   * @returns {Promise<string>}
   */
  #getDummyHash() {
    this.#dummyHash ??= this.hashService.hash(randomUUID()).catch((err) => {
      this.#dummyHash = null;
      throw err;
    });
    return this.#dummyHash;
  }
}

function invalidToken() {
  return ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
}

function invalidCredentials() {
  return ApiError.unauthorized(
    AUTH_MODULE_MESSAGES.INVALID_CREDENTIALS,
    ERROR_CODES.INVALID_CREDENTIALS,
  );
}
