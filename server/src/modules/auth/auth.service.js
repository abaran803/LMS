import { randomUUID } from 'node:crypto';

import { ACCOUNT_TYPES, AUTH_MESSAGES, ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import {
  getEmailVerificationStatus,
  withEmailVerification,
} from '#common/helpers/emailVerification.helper.js';
import ApiError from '#common/utils/ApiError.js';
import logger from '#common/utils/logger.js';

import {
  ACCOUNT_TOKEN_RESEND_COOLDOWN_MS,
  ACCOUNT_TOKEN_TTL_MS,
  ACCOUNT_TOKEN_TYPES,
  AUTH_MODULE_MESSAGES,
  CLIENT_LINK_PATHS,
  CLIENT_LINK_TOKEN_PARAM,
} from './auth.constants.js';
import { buildPasswordResetEmail, buildVerificationEmail } from './auth.emails.js';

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
 *
 * Email verification: a new account is unverified. It may sign in for a grace period
 * (`EMAIL_VERIFICATION_GRACE_PERIOD_MS` after registration), but its access tokens carry
 * `ev: false` and `authenticate` rejects them, so only the routes using
 * `authenticateAllowUnverified` work. After the grace period, login and refresh are refused until
 * the email is verified.
 *
 * Emailed links (verification, password reset) carry a one-time token stored hashed in
 * `account_tokens`, valid for `ACCOUNT_TOKEN_TTL_MS` and only while the account still has the
 * email it was sent to. Issuing a token and sending its email runs in the background (there is no
 * job queue yet): the request doesn't wait for the mail provider, a failure is only logged, and
 * the forgot-password / resend endpoints answer in the same time whether or not the account
 * exists.
 */
export default class AuthService {
  /** @type {Promise<string> | null} */
  #dummyHash = null;

  /**
   * @param {{
   *   userService: import('#modules/user/user.service.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   refreshTokenRepository: import('./refreshToken.repository.js').default,
   *   accountTokenRepository: import('./accountToken.repository.js').default,
   *   hashService: import('#common/services/hash.service.js').HashService,
   *   tokenService: import('#common/services/token.service.js').TokenService,
   *   mailService: import('#common/services/mail.service.js').MailService,
   *   database: import('#database/index.js').Database,
   *   clientUrl: string,
   * }} deps `clientUrl`: base URL of the web client, for the links in emails.
   */
  constructor({
    userService,
    userRepository,
    refreshTokenRepository,
    accountTokenRepository,
    hashService,
    tokenService,
    mailService,
    database,
    clientUrl,
  }) {
    this.userService = userService;
    this.userRepository = userRepository;
    this.refreshTokenRepository = refreshTokenRepository;
    this.accountTokenRepository = accountTokenRepository;
    this.hashService = hashService;
    this.tokenService = tokenService;
    this.mailService = mailService;
    this.database = database;
    this.clientUrl = clientUrl;
  }

  /**
   * Creates a `user` account, whatever the caller sent, signs it in (unverified, so with a
   * restricted access token) and emails a verification link.
   * @param {{ email: string, password: string, name: string }} data Validated `registerBody`.
   * @returns {Promise<{ user: object, tokens: AuthTokens }>} `user.emailVerification` holds the
   *   grace period deadline.
   * @throws {ApiError} 409 when the email is taken.
   */
  async register({ email, password, name }) {
    const user = await this.userService.create({
      email,
      password,
      name,
      accountType: ACCOUNT_TYPES.USER,
    });
    const tokens = await this.#issueTokens(user, randomUUID());
    this.#emailAccountTokenInBackground(user, ACCOUNT_TOKEN_TYPES.EMAIL_VERIFICATION);
    return { user: withEmailVerification(user), tokens };
  }

  /**
   * Checks the credentials and signs the user in. A bcrypt compare runs even when the email is
   * unknown, against a dummy hash, so response time doesn't reveal which emails are registered.
   * @param {{ email: string, password: string }} credentials Validated `loginBody`.
   * @returns {Promise<{ user: object, tokens: AuthTokens }>} `user.emailVerification` holds the
   *   verification status (and the grace period deadline while unverified).
   * @throws {ApiError} 401 `INVALID_CREDENTIALS`, 403 when the account is inactive, 403
   *   `EMAIL_NOT_VERIFIED` when unverified past the grace period.
   */
  async login({ email, password }) {
    const account = await this.userRepository.findByEmailWithPassword(email);
    const hash = account?.passwordHash ?? (await this.#getDummyHash());
    const isMatch = await this.hashService.compare(password, hash);

    if (!account || !isMatch) throw invalidCredentials();
    // Only after the password matched, so this doesn't tell a guesser the account exists.
    if (!account.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);
    assertWithinGracePeriod(account);

    // `null` if the account was deleted between the read and now.
    const user = await this.userRepository.touchLastLogin(account.id);
    if (!user) throw invalidCredentials();

    return {
      user: withEmailVerification(user),
      tokens: await this.#issueTokens(user, randomUUID()),
    };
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
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`, 403 when the account is inactive,
   *   403 `EMAIL_NOT_VERIFIED` when unverified past the grace period.
   */
  async refresh({ refreshToken }) {
    const stored = await this.#findStoredToken(refreshToken);
    if (!stored) throw invalidToken();
    if (stored.revokedAt) return this.#rejectReuse(stored);

    const user = await this.userRepository.findById(stored.userId);
    if (!user) throw invalidToken();
    if (!user.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);
    assertWithinGracePeriod(user);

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
   * Verifies the account's email with the token from a verification link. Idempotent for an
   * account verified some other way meanwhile (the token is still used up). The access tokens
   * already issued keep `ev: false`: the client refreshes to get verified ones.
   * @param {{ token: string }} body Validated `verifyEmailBody`.
   * @returns {Promise<void>}
   * @throws {ApiError} 400 `ACCOUNT_TOKEN_INVALID`.
   */
  async verifyEmail({ token }) {
    const type = ACCOUNT_TOKEN_TYPES.EMAIL_VERIFICATION;
    const { stored, user } = await this.#findAccountTokenOwner(token, type);

    await this.#useAccountToken(stored, async (tx) => {
      if (!user.emailVerifiedAt) await this.userRepository.markEmailVerified(user.id, tx);
    });
  }

  /**
   * Emails a new verification link, if the email belongs to an active, unverified account and no
   * link was sent in the last `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS`. Public (works after the grace
   * period too, when the user can't sign in) and answers the same in every case.
   * @param {{ email: string }} body Validated `emailBody`.
   * @returns {Promise<void>}
   */
  async resendVerification({ email }) {
    const user = await this.userRepository.findByEmail(email);
    if (!user?.isActive || user.emailVerifiedAt) return;

    this.#emailAccountTokenInBackground(user, ACCOUNT_TOKEN_TYPES.EMAIL_VERIFICATION, {
      respectCooldown: true,
    });
  }

  /**
   * Emails a password reset link, if the email belongs to an active account and no link was
   * sent in the last `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS`. Answers the same in every case.
   * @param {{ email: string }} body Validated `emailBody`.
   * @returns {Promise<void>}
   */
  async forgotPassword({ email }) {
    const user = await this.userRepository.findByEmail(email);
    if (!user?.isActive) return;

    this.#emailAccountTokenInBackground(user, ACCOUNT_TOKEN_TYPES.PASSWORD_RESET, {
      respectCooldown: true,
    });
  }

  /**
   * Sets a new password with the token from a reset link. In the same transaction it revokes
   * every session (refresh token family) and, since the link proves the user owns the email,
   * marks an unverified email as verified. Access tokens already issued stay valid until they
   * expire.
   * @param {{ token: string, password: string }} body Validated `resetPasswordBody`.
   * @returns {Promise<void>}
   * @throws {ApiError} 400 `ACCOUNT_TOKEN_INVALID`, 403 when the account is inactive (the token
   *   is not used up).
   */
  async resetPassword({ token, password }) {
    const type = ACCOUNT_TOKEN_TYPES.PASSWORD_RESET;
    const { stored, user } = await this.#findAccountTokenOwner(token, type);
    if (!user.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    // Hashed only after the token checked out, so invalid links don't cost a bcrypt round.
    const passwordHash = await this.hashService.hash(password);
    await this.#useAccountToken(stored, async (tx) => {
      const updated = await this.userRepository.updatePassword(user.id, passwordHash, tx);
      if (!updated) throw invalidAccountToken();
      if (!user.emailVerifiedAt) await this.userRepository.markEmailVerified(user.id, tx);
      await this.refreshTokenRepository.revokeAllForUser(user.id, {}, tx);
    });
  }

  /**
   * Looks up a usable one-time token and its account. The account must still exist and still
   * have the email the link was sent to.
   * @param {string} token The raw token from the link.
   * @param {string} type An `ACCOUNT_TOKEN_TYPES` value.
   * @returns {Promise<{ stored: object, user: object }>}
   * @throws {ApiError} 400 `ACCOUNT_TOKEN_INVALID`.
   */
  async #findAccountTokenOwner(token, type) {
    const stored = await this.accountTokenRepository.findUsable(
      this.tokenService.hashToken(token),
      type,
    );
    if (!stored) throw invalidAccountToken();

    const user = await this.userRepository.findById(stored.userId);
    if (!user || user.email !== stored.email) throw invalidAccountToken();

    return { stored, user };
  }

  /**
   * In one transaction: uses up the token (conditionally, so a concurrent request with the same
   * token loses), runs `apply`, and deletes the account's other unused tokens of that type. An
   * error from `apply` rolls everything back, so the token stays usable.
   * @param {{ id: string, userId: string, type: string }} stored
   * @param {(tx: import('#src/generated/prisma/index.js').Prisma.TransactionClient) => Promise<void>} apply
   * @returns {Promise<void>}
   * @throws {ApiError} 400 `ACCOUNT_TOKEN_INVALID` when the token was used meanwhile.
   */
  async #useAccountToken(stored, apply) {
    await this.database.transaction(async (tx) => {
      const isUsed = await this.accountTokenRepository.consumeIfUnused(stored.id, tx);
      if (!isUsed) throw invalidAccountToken();
      await apply(tx);
      await this.accountTokenRepository.deleteUnused(stored.userId, stored.type, tx);
    });
  }

  /**
   * Starts `#emailAccountToken` without awaiting it. It never rejects: failures are logged.
   * @param {{ id: string, email: string, name: string }} user
   * @param {string} type
   * @param {{ respectCooldown?: boolean }} [options]
   */
  #emailAccountTokenInBackground(user, type, options) {
    this.#emailAccountToken(user, type, options).catch((err) => {
      logger.error(
        { err, userId: user.id, kind: type },
        AUTH_MODULE_MESSAGES.ACCOUNT_TOKEN_EMAIL_FAILED,
      );
    });
  }

  /**
   * Replaces the account's unused tokens of `type` with a new one and emails its link.
   * @param {{ id: string, email: string, name: string }} user
   * @param {string} type
   * @param {{ respectCooldown?: boolean }} [options] Skip when a token of this type was issued
   *   less than `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS` ago.
   * @returns {Promise<void>}
   */
  async #emailAccountToken(user, type, { respectCooldown = false } = {}) {
    if (respectCooldown) {
      const latest = await this.accountTokenRepository.findLatest(user.id, type);
      if (latest && Date.now() - latest.createdAt.getTime() < ACCOUNT_TOKEN_RESEND_COOLDOWN_MS) {
        return;
      }
    }

    const token = this.tokenService.generateOneTimeToken();
    const ttlMs = ACCOUNT_TOKEN_TTL_MS[type];
    await this.database.transaction(async (tx) => {
      await this.accountTokenRepository.deleteUnused(user.id, type, tx);
      await this.accountTokenRepository.create(
        {
          userId: user.id,
          type,
          tokenHash: this.tokenService.hashToken(token),
          email: user.email,
          expiresAt: new Date(Date.now() + ttlMs),
        },
        tx,
      );
    });

    const isReset = type === ACCOUNT_TOKEN_TYPES.PASSWORD_RESET;
    const link = this.#buildClientLink(
      isReset ? CLIENT_LINK_PATHS.RESET_PASSWORD : CLIENT_LINK_PATHS.VERIFY_EMAIL,
      token,
    );
    const buildEmail = isReset ? buildPasswordResetEmail : buildVerificationEmail;
    await this.mailService.trySend(
      { to: user.email, ...buildEmail({ name: user.name, link, ttlMs }) },
      { userId: user.id, kind: type },
    );
  }

  /**
   * `<CLIENT_URL><path>?token=<token>`. `CLIENT_URL` may contain a path, so the URL is built by
   * concatenation, not resolved against it.
   * @param {string} path
   * @param {string} token
   * @returns {string}
   */
  #buildClientLink(path, token) {
    const url = new URL(`${this.clientUrl}${path}`);
    url.searchParams.set(CLIENT_LINK_TOKEN_PARAM, token);
    return url.toString();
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

function invalidAccountToken() {
  return new ApiError(HTTP_STATUS.BAD_REQUEST, AUTH_MODULE_MESSAGES.ACCOUNT_TOKEN_INVALID, {
    code: ERROR_CODES.ACCOUNT_TOKEN_INVALID,
  });
}

/**
 * Refuses sign-in (login, refresh) for an unverified account past its grace period. Within it,
 * sign-in works but the access token is restricted (`ev: false`).
 * @param {{ emailVerifiedAt: Date | null, createdAt: Date }} user
 * @throws {ApiError} 403 `EMAIL_NOT_VERIFIED`, `details.deadline` = when the period ended.
 */
function assertWithinGracePeriod(user) {
  const { isGracePeriodOver, deadline } = getEmailVerificationStatus(user);
  if (!isGracePeriodOver) return;

  throw new ApiError(HTTP_STATUS.FORBIDDEN, AUTH_MODULE_MESSAGES.GRACE_PERIOD_OVER, {
    code: ERROR_CODES.EMAIL_NOT_VERIFIED,
    details: { deadline },
  });
}

function invalidCredentials() {
  return ApiError.unauthorized(
    AUTH_MODULE_MESSAGES.INVALID_CREDENTIALS,
    ERROR_CODES.INVALID_CREDENTIALS,
  );
}
