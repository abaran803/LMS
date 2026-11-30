/**
 * Base class for module repositories (§6.1). It wraps the Prisma model delegate with the common
 * CRUD queries, applies the soft-delete scope and always returns only the whitelisted `select`.
 *
 * Every method takes an optional `tx` (from `database.transaction`) as its LAST argument; without
 * it the shared client is used. Repositories never throw HTTP errors: "not found" is `null` /
 * `false`, and the service decides what that means.
 */
import { SORT_ORDER } from '#common/constants/index.js';
import defaultDatabase from '#database/index.js';

/** Prisma error thrown when `update` finds no row matching `where`. */
const PRISMA_KNOWN_REQUEST_ERROR = 'PrismaClientKnownRequestError';
const PRISMA_RECORD_NOT_FOUND = 'P2025';

/**
 * Used when `findAndCount` gets no `orderBy`. Offset pagination needs a stable order, so `id`
 * breaks ties between rows created in the same instant. Every model has both fields (§9).
 */
const DEFAULT_ORDER_BY = Object.freeze([
  Object.freeze({ createdAt: SORT_ORDER.DESC }),
  Object.freeze({ id: SORT_ORDER.DESC }),
]);

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * @typedef {object} BaseRepositoryOptions
 * @property {boolean} [softDelete] Model has `deletedAt`; reads skip deleted rows, delete sets it.
 * @property {Record<string, unknown>} select Whitelist of returned fields. Required, because Prisma
 *   returns every scalar field (secrets included) when it is missing.
 * @property {import('#database/index.js').Database} [database] Defaults to the shared instance.
 */

/**
 * @typedef {object} FindAndCountParams
 * @property {Record<string, unknown>} [where]
 * @property {number} [limit] Prisma `take`.
 * @property {number} [offset] Prisma `skip`.
 * @property {Record<string, unknown> | Record<string, unknown>[]} [orderBy] Must come from a
 *   `*_SORTABLE_FIELDS` whitelist when built from user input (§9).
 */

export default class BaseRepository {
  /** @type {string} */
  #modelName;
  /** @type {boolean} */
  #softDelete;
  /** @type {Record<string, unknown>} */
  #select;
  /** @type {import('#database/index.js').Database} */
  #database;

  /**
   * @param {string} modelName Prisma Client delegate name (camelCase, e.g. `'course'`).
   * @param {BaseRepositoryOptions} options
   */
  constructor(modelName, { softDelete = false, select, database = defaultDatabase } = {}) {
    if (!(modelName in database.client)) {
      throw new TypeError(`${this.constructor.name}: unknown Prisma model "${modelName}"`);
    }
    if (!select || typeof select !== 'object' || Object.keys(select).length === 0) {
      throw new TypeError(`${this.constructor.name}: a non-empty "select" is required`);
    }

    this.#modelName = modelName;
    this.#softDelete = softDelete;
    this.#select = select;
    this.#database = database;
  }

  /** The whitelisted fields every query returns. Subclass queries should pass it too. */
  get select() {
    return this.#select;
  }

  /**
   * The Prisma model delegate, bound to `tx` when inside a transaction.
   * @param {TransactionClient} [tx]
   */
  model(tx) {
    return (tx ?? this.#database.client)[this.#modelName];
  }

  /**
   * Adds the soft-delete filter to `where`. Use it in every subclass read, so deleted rows are
   * never returned (§6.1).
   * @param {Record<string, unknown>} [where]
   * @returns {Record<string, unknown>}
   */
  scope(where = {}) {
    return this.#softDelete ? { ...where, deletedAt: null } : where;
  }

  /**
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findById(id, tx) {
    return this.findOne({ id }, tx);
  }

  /**
   * First matching row (not deleted), or `null`.
   * @param {Record<string, unknown>} where
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>}
   */
  findOne(where, tx) {
    return this.model(tx).findFirst({ where: this.scope(where), select: this.#select });
  }

  /**
   * One page of rows plus the total matching count, for paginated lists. Pass `limit`/`offset`
   * from `getPaginationParams`.
   * @param {FindAndCountParams} [params]
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ rows: object[], total: number }>}
   */
  async findAndCount({ where, limit, offset, orderBy = DEFAULT_ORDER_BY } = {}, tx) {
    const scopedWhere = this.scope(where);
    const model = this.model(tx);

    const [rows, total] = await Promise.all([
      model.findMany({
        where: scopedWhere,
        select: this.#select,
        orderBy: /** @type {any} */ (orderBy),
        take: limit,
        skip: offset,
      }),
      model.count({ where: scopedWhere }),
    ]);

    return { rows, total };
  }

  /**
   * @param {Record<string, unknown>} data
   * @param {TransactionClient} [tx]
   * @returns {Promise<object>} The created row (only `select` fields).
   */
  create(data, tx) {
    return this.model(tx).create({ data, select: this.#select });
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} data
   * @param {TransactionClient} [tx]
   * @returns {Promise<object | null>} The updated row, or `null` if missing / soft-deleted.
   */
  async updateById(id, data, tx) {
    try {
      // A non-unique field (`deletedAt`) next to `id` is allowed in `update`'s `where`, so the
      // soft-delete check and the update are one atomic query.
      return await this.model(tx).update({
        where: this.scope({ id }),
        data,
        select: this.#select,
      });
    } catch (err) {
      if (isRecordNotFound(err)) return null;
      throw err;
    }
  }

  /**
   * Soft-deletes (sets `deletedAt`) or hard-deletes the row.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if there was no (non-deleted) row.
   */
  async deleteById(id, tx) {
    const model = this.model(tx);
    // `*Many` variants return a count instead of throwing P2025 when nothing matches.
    const { count } = this.#softDelete
      ? await model.updateMany({ where: this.scope({ id }), data: { deletedAt: new Date() } })
      : await model.deleteMany({ where: { id } });

    return count > 0;
  }

  /**
   * @param {Record<string, unknown>} where
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>}
   */
  async exists(where, tx) {
    const row = await this.model(tx).findFirst({ where: this.scope(where), select: { id: true } });
    return row !== null;
  }
}

/**
 * Matched by name/code, not `instanceof`, so this file doesn't depend on the generated client
 * (same approach as `errorHandler`).
 * @param {unknown} err
 */
function isRecordNotFound(err) {
  return (
    /** @type {any} */ (err)?.name === PRISMA_KNOWN_REQUEST_ERROR &&
    /** @type {any} */ (err)?.code === PRISMA_RECORD_NOT_FOUND
  );
}
