import BaseRepository from '#common/base/BaseRepository.js';

import { USER_MODEL, USER_PUBLIC_SELECT } from './user.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `users`. Soft-deletable. Emails are stored lowercase (a DB CHECK enforces it),
 * so lookups compare with `=` and use the partial unique index; callers pass emails already
 * normalized by the joi `emailField`.
 */
export default class UserRepository extends BaseRepository {
  constructor() {
    super(USER_MODEL, { softDelete: true, select: USER_PUBLIC_SELECT });
  }

  /**
   * @param {string} email Lowercase.
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findByEmail(email, tx) {
    return this.findOne({ email }, tx);
  }

  /**
   * Like `findByEmail`, plus `passwordHash`. For credential checks inside the auth module only:
   * never return its result to a client (§11).
   * @param {string} email Lowercase.
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findByEmailWithPassword(email, tx) {
    return this.model(tx).findFirst({
      where: this.scope({ email }),
      select: { ...this.select, passwordHash: true },
    });
  }

  /**
   * Like `findById`, plus `passwordHash`. For credential checks inside the auth module only:
   * never return its result to a client (§11).
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findByIdWithPassword(id, tx) {
    return this.model(tx).findFirst({
      where: this.scope({ id }),
      select: { ...this.select, passwordHash: true },
    });
  }

  /**
   * Replaces the stored password hash.
   * @param {string} id
   * @param {string} passwordHash Already hashed.
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>} The updated user, or `null` if missing / deleted.
   */
  updatePassword(id, passwordHash, tx) {
    return this.updateById(id, { passwordHash }, tx);
  }

  /**
   * Sets `emailVerifiedAt` to now.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>} The updated user, or `null` if missing / deleted.
   */
  markEmailVerified(id, tx) {
    return this.updateById(id, { emailVerifiedAt: new Date() }, tx);
  }

  /**
   * Sets `lastLoginAt` to now.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>} The updated user, or `null` if missing / deleted.
   */
  touchLastLogin(id, tx) {
    return this.updateById(id, { lastLoginAt: new Date() }, tx);
  }

  /**
   * Locks the user's row (`SELECT … FOR UPDATE`) until the transaction ends, so other
   * transactions that lock the same user wait. Used by the borrow module to serialize one user's
   * borrows (the 3-book limit). Needs a transaction: a lock outside one is released at once.
   * @param {string} id
   * @param {TransactionClient} tx
   * @returns {Promise<{ id: string, isActive: boolean } | null>} `null` if missing / deleted.
   */
  async lockForUpdate(id, tx) {
    const rows = await tx.$queryRaw`
      SELECT id, is_active AS "isActive" FROM users
      WHERE id = ${id}::uuid AND deleted_at IS NULL
      FOR UPDATE`;
    return rows[0] ?? null;
  }

  /**
   * Whether a non-deleted account uses `email`, optionally ignoring one user (for updates).
   * @param {string} email Lowercase.
   * @param {{ excludeId?: string }} [options]
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>}
   */
  emailExists(email, { excludeId } = {}, tx) {
    return this.exists(excludeId ? { email, id: { not: excludeId } } : { email }, tx);
  }

  /**
   * One page of users with optional filters. `orderBy` must come from `USER_SORTABLE_FIELDS`.
   * @param {object} params
   * @param {string} [params.search] Case-insensitive match on name or email.
   * @param {string} [params.accountType]
   * @param {boolean} [params.isActive]
   * @param {number} params.limit
   * @param {number} params.offset
   * @param {Record<string, string>[]} params.orderBy
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ rows: object[], total: number }>}
   */
  list({ search, accountType, isActive, limit, offset, orderBy }, tx) {
    const where = {};
    if (accountType !== undefined) where.accountType = accountType;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.findAndCount({ where, limit, offset, orderBy }, tx);
  }
}
