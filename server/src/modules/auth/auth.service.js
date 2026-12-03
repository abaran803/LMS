import { randomUUID } from 'node:crypto';

import { ACCOUNT_TYPES, AUTH_MESSAGES, ERROR_CODES } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';

import { AUTH_MODULE_MESSAGES } from './auth.constants.js';

/** @typedef {import('#common/services/token.service.js').AuthTokens} AuthTokens */

/**
 * Registration, login, token refresh and password change (§14.2). Accounts are created and read through the
 * `user` module's service and repository; this service only adds the credential checks.
 */
export default class AuthService {
  /** @type {Promise<string> | null} */
  #dummyHash = null;

  /**
   * @param {{
   *   userService: import('#modules/user/user.service.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   hashService: import('#common/services/hash.service.js').HashService,
   *   tokenService: import('#common/services/token.service.js').TokenService,
   * }} deps
   */
  constructor({ userService, userRepository, hashService, tokenService }) {
    this.userService = userService;
    this.userRepository = userRepository;
    this.hashService = hashService;
    this.tokenService = tokenService;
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
    return { user, tokens: this.tokenService.generateAuthTokens(user) };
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

    return { user, tokens: this.tokenService.generateAuthTokens(user) };
  }

  /**
   * Issues a new token pair. The user is read again, so a deleted, deactivated or changed
   * account takes effect here (the refresh token carries only the id).
   * @param {{ refreshToken: string }} body Validated `refreshBody`.
   * @returns {Promise<{ tokens: AuthTokens }>}
   * @throws {ApiError} 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`, 403 when the account is inactive.
   */
  async refresh({ refreshToken }) {
    const { id } = this.tokenService.verifyRefreshToken(refreshToken);

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
    }
    if (!user.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    return { tokens: this.tokenService.generateAuthTokens(user) };
  }

  /**
   * Changes the signed-in user's password after checking the current one. A wrong current
   * password is a 400, not a 401, so clients don't mistake it for an expired session. Tokens
   * already issued stay valid until they expire (stateless for now; revocation is step 3).
   * @param {string} userId From the access token.
   * @param {{ currentPassword: string, newPassword: string }} body Validated `changePasswordBody`.
   * @returns {Promise<void>}
   * @throws {ApiError} 400 wrong current password, 401 account gone, 403 inactive account.
   */
  async changePassword(userId, { currentPassword, newPassword }) {
    const account = await this.userRepository.findByIdWithPassword(userId);
    // The access token outlived the account (deleted after it was issued).
    if (!account) {
      throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
    }
    if (!account.isActive) throw ApiError.forbidden(AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE);

    const isMatch = await this.hashService.compare(currentPassword, account.passwordHash);
    if (!isMatch) throw ApiError.badRequest(AUTH_MODULE_MESSAGES.INCORRECT_CURRENT_PASSWORD);

    const passwordHash = await this.hashService.hash(newPassword);
    const user = await this.userRepository.updatePassword(userId, passwordHash);
    if (!user) {
      throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
    }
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

function invalidCredentials() {
  return ApiError.unauthorized(
    AUTH_MODULE_MESSAGES.INVALID_CREDENTIALS,
    ERROR_CODES.INVALID_CREDENTIALS,
  );
}
