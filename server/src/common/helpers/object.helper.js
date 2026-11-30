/**
 * Pure object helpers. They never mutate their input and only look at own enumerable keys, so
 * prototype properties (e.g. a polluted `Object.prototype`) are never copied.
 */

/**
 * Returns a new object with only the given keys that `obj` actually has.
 *
 * @template {object} T
 * @template {keyof T} K
 * @param {T | null | undefined} obj
 * @param {readonly K[]} keys
 * @returns {Pick<T, K>}
 */
export function pick(obj, keys) {
  const result = /** @type {Pick<T, K>} */ ({});
  if (obj === null || obj === undefined) return result;

  for (const key of keys) {
    if (Object.hasOwn(obj, key)) result[key] = obj[key];
  }
  return result;
}

/**
 * Returns a new object with every own key of `obj` except the given ones.
 *
 * @template {object} T
 * @template {keyof T} K
 * @param {T | null | undefined} obj
 * @param {readonly K[]} keys
 * @returns {Omit<T, K>}
 */
export function omit(obj, keys) {
  if (obj === null || obj === undefined) return /** @type {Omit<T, K>} */ ({});

  const excluded = new Set(keys);
  return /** @type {Omit<T, K>} */ (
    Object.fromEntries(Object.entries(obj).filter(([key]) => !excluded.has(key)))
  );
}
