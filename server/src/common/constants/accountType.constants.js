/**
 * Account types (§14.1). They mirror the Prisma `enum AccountType` in schema.prisma: change both
 * together. Used by joi schemas and by `authorize(...)`.
 */
export const ACCOUNT_TYPES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin',
});

export const ACCOUNT_TYPE_VALUES = Object.freeze(Object.values(ACCOUNT_TYPES));
