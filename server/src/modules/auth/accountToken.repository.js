import BaseRepository from '#common/base/BaseRepository.js';
import { SORT_ORDER } from '#common/constants/index.js';

import { ACCOUNT_TOKEN_MODEL, ACCOUNT_TOKEN_SELECT } from './auth.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `account_tokens` (one-time email link tokens, not soft-deletable). Tokens are
 * looked up by their SHA-256 hash. Using one sets `usedAt` with a conditional `updateMany`
 * (`usedAt: null`), so two concurrent requests can never both use the same token.
 */
export default class AccountTokenRepository extends BaseRepository {
  constructor() {
    super(ACCOUNT_TOKEN_MODEL, { select: ACCOUNT_TOKEN_SELECT });
  }

  /**
   * A token that is neither used nor expired.
   * @param {string} tokenHash
   * @param {string} type An `ACCOUNT_TOKEN_TYPES` value.
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findUsable(tokenHash, type, tx) {
    return this.findOne({ tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } }, tx);
  }

  /**
   * The most recently issued token of a type for a user, used or not.
   * @param {string} userId
   * @param {string} type
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findLatest(userId, type, tx) {
    return this.model(tx).findFirst({
      where: { userId, type },
      select: this.select,
      orderBy: { createdAt: SORT_ORDER.DESC },
    });
  }

  /**
   * Marks a token as used unless it already is.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if it was already used (or doesn't exist).
   */
  async consumeIfUnused(id, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { id, usedAt: null },
      data: { usedAt: new Date() },
    });
    return count > 0;
  }

  /**
   * Deletes a user's unused tokens of one type, so only the next one issued (or none) works.
   * @param {string} userId
   * @param {string} type
   * @param {TransactionClient} [tx]
   * @returns {Promise<number>} How many were deleted.
   */
  async deleteUnused(userId, type, tx) {
    const { count } = await this.model(tx).deleteMany({ where: { userId, type, usedAt: null } });
    return count;
  }
}
