import { SORT_ORDER } from '#common/constants/index.js';
import { withEmailVerification } from '#common/helpers/emailVerification.helper.js';
import { getPaginationParams, buildPaginationMeta } from '#common/helpers/pagination.helper.js';
import { pick } from '#common/helpers/object.helper.js';
import ApiError from '#common/utils/ApiError.js';

import { USER_MESSAGES, USER_PROFILE_FIELDS, USER_SORTABLE_FIELDS } from './user.constants.js';

/**
 * User management (§14.1). Admin rules live here, not in the routes: an admin can't delete,
 * deactivate or change the account type of their own account, so the last admin can't lock
 * everyone out by accident.
 */
export default class UserService {
  /**
   * @param {{
   *   userRepository: import('./user.repository.js').default,
   *   hashService: import('#common/services/hash.service.js').HashService,
   * }} deps
   */
  constructor({ userRepository, hashService }) {
    this.userRepository = userRepository;
    this.hashService = hashService;
  }

  /**
   * @param {string} id
   * @returns {Promise<object>}
   * @throws {ApiError} 404 when missing or deleted.
   */
  async getById(id) {
    const user = await this.userRepository.findById(id);
    if (!user) throw ApiError.notFound(USER_MESSAGES.NOT_FOUND);
    return user;
  }

  /**
   * The signed-in user's own profile, with its `emailVerification` status (grace period
   * deadline and countdown while unverified).
   * @param {string} id
   * @returns {Promise<object>}
   * @throws {ApiError} 404 when missing or deleted.
   */
  async getMe(id) {
    return withEmailVerification(await this.getById(id));
  }

  /**
   * Paginated list for admins.
   * @param {{ page: number, limit: number, sortBy: string, sortOrder: string, search?: string,
   *   accountType?: string, isActive?: boolean }} query Validated `listUsersQuery`.
   * @returns {Promise<{ users: object[], meta: import('#common/helpers/pagination.helper.js').PaginationMeta }>}
   */
  async list({ page, limit, sortBy, sortOrder, search, accountType, isActive }) {
    const pagination = getPaginationParams({ page, limit });
    const field = USER_SORTABLE_FIELDS[sortBy];
    // `id` breaks ties so offset pages stay stable when the sort field has duplicates.
    const orderBy = [{ [field]: sortOrder }, { id: SORT_ORDER.DESC }];

    const { rows, total } = await this.userRepository.list({
      search,
      accountType,
      isActive,
      limit: pagination.limit,
      offset: pagination.offset,
      orderBy,
    });

    return {
      users: rows,
      meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
    };
  }

  /**
   * Creates an account with a hashed password. Used by admins (any account type) and, later, by
   * auth registration (which forces `user`).
   * @param {{ email: string, password: string, name: string } & Record<string, unknown>} data
   * @returns {Promise<object>}
   * @throws {ApiError} 409 when the email is taken.
   */
  async create({ password, ...data }) {
    await this.#assertEmailAvailable(data.email);
    const passwordHash = await this.hashService.hash(password);
    // A concurrent create with the same email still fails on the unique index → P2002 → 409.
    return this.userRepository.create({ ...data, passwordHash });
  }

  /**
   * The signed-in user's own profile update. Only `USER_PROFILE_FIELDS` are applied, whatever
   * the caller passes.
   * @param {string} userId
   * @param {Record<string, unknown>} data
   * @returns {Promise<object>}
   */
  async updateProfile(userId, data) {
    return this.#updateOrThrow(userId, pick(data, USER_PROFILE_FIELDS));
  }

  /**
   * Admin update of any account. A new email address is unverified until its owner verifies it.
   * @param {string} actorId The admin making the change.
   * @param {string} id
   * @param {Record<string, unknown>} data Validated `updateUserBody`.
   * @returns {Promise<object>}
   * @throws {ApiError} 403 on own access change, 404 missing, 409 email taken.
   */
  async update(actorId, id, data) {
    const changesAccess = data.accountType !== undefined || data.isActive !== undefined;
    if (actorId === id && changesAccess) {
      throw ApiError.forbidden(USER_MESSAGES.CANNOT_CHANGE_OWN_ACCESS);
    }
    if (data.email === undefined) return this.#updateOrThrow(id, data);

    await this.#assertEmailAvailable(data.email, id);
    const current = await this.getById(id);
    const isNewEmail = current.email !== data.email;
    return this.#updateOrThrow(id, isNewEmail ? { ...data, emailVerifiedAt: null } : data);
  }

  /**
   * Soft delete.
   * @param {string} actorId The admin making the change.
   * @param {string} id
   * @returns {Promise<void>}
   * @throws {ApiError} 403 when deleting self, 404 when missing.
   */
  async delete(actorId, id) {
    if (actorId === id) throw ApiError.forbidden(USER_MESSAGES.CANNOT_DELETE_SELF);

    const isDeleted = await this.userRepository.deleteById(id);
    if (!isDeleted) throw ApiError.notFound(USER_MESSAGES.NOT_FOUND);
  }

  async #updateOrThrow(id, data) {
    const user = await this.userRepository.updateById(id, data);
    if (!user) throw ApiError.notFound(USER_MESSAGES.NOT_FOUND);
    return user;
  }

  async #assertEmailAvailable(email, excludeId) {
    if (await this.userRepository.emailExists(email, { excludeId })) {
      throw ApiError.conflict(USER_MESSAGES.EMAIL_TAKEN);
    }
  }
}
