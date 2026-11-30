import { describe, expect, it } from 'vitest';

import { omit, pick } from '#common/helpers/object.helper.js';

describe('pick', () => {
  it('returns only the requested keys', () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ['a', 'c'])).toEqual({ a: 1, c: 3 });
  });

  it('skips keys the object does not have', () => {
    expect(pick({ a: 1 }, ['a', 'b'])).toEqual({ a: 1 });
  });

  it('keeps own keys whose value is undefined', () => {
    expect(pick({ a: undefined }, ['a'])).toHaveProperty('a', undefined);
  });

  it('ignores inherited keys', () => {
    const obj = Object.create({ inherited: true });
    expect(pick(obj, ['inherited'])).toEqual({});
  });

  it('does not mutate the input', () => {
    const obj = { a: 1, b: 2 };
    pick(obj, ['a']);
    expect(obj).toEqual({ a: 1, b: 2 });
  });

  it.each([null, undefined])('returns {} for %s', (input) => {
    expect(pick(input, ['a'])).toEqual({});
  });
});

describe('omit', () => {
  it('returns every key except the given ones', () => {
    expect(omit({ a: 1, b: 2, c: 3 }, ['b'])).toEqual({ a: 1, c: 3 });
  });

  it('ignores keys the object does not have', () => {
    expect(omit({ a: 1 }, ['b'])).toEqual({ a: 1 });
  });

  it('ignores inherited keys', () => {
    const obj = Object.assign(Object.create({ inherited: true }), { own: 1 });
    expect(omit(obj, [])).toEqual({ own: 1 });
  });

  it('returns a new object and does not mutate the input', () => {
    const obj = { a: 1, b: 2 };
    const result = omit(obj, ['a']);
    expect(result).not.toBe(obj);
    expect(obj).toEqual({ a: 1, b: 2 });
  });

  it.each([null, undefined])('returns {} for %s', (input) => {
    expect(omit(input, ['a'])).toEqual({});
  });
});
