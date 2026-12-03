import BaseRepository from '#common/base/BaseRepository.js';

import { REFRESH_TOKEN_MODEL, REFRESH_TOKEN_SELECT } from './auth.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `refresh_tokens` (not soft-deletable). Tokens are looked up by their SHA-256
 * hash. Revoking sets `revokedAt`; every revoke is a conditional `updateMany`
 * (`revokedAt: null`), so two concurrent requests can never both revoke the same row.
 */
export default class RefreshTokenRepository extends BaseRepository {
  constructor() {
    super(REFRESH_TOKEN_MODEL, { select: REFRESH_TOKEN_SELECT });
  }

  /**
   * @param {string} tokenHash
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findByTokenHash(tokenHash, tx) {
    return this.findOne({ tokenHash }, tx);
  }

  /**
   * Revokes one token unless it already is.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if it was already revoked (or doesn't exist).
   */
  async revokeIfActive(id, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count > 0;
  }

  /**
   * Revokes every active token of a family (one session).
   * @param {string} familyId
   * @param {TransactionClient} [tx]
   * @returns {Promise<number>} How many tokens were revoked.
   */
  async revokeFamily(familyId, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count;
  }

  /**
   * Revokes every active token of a user, optionally keeping one family (the current session).
   * @param {string} userId
   * @param {{ exceptFamilyId?: string | null }} [options]
   * @param {TransactionClient} [tx]
   * @returns {Promise<number>} How many tokens were revoked.
   */
  async revokeAllForUser(userId, { exceptFamilyId } = {}, tx) {
    const where = { userId, revokedAt: null };
    if (exceptFamilyId) where.familyId = { not: exceptFamilyId };

    const { count } = await this.model(tx).updateMany({
      where,
      data: { revokedAt: new Date() },
    });
    return count;
  }
}
