/** Prisma Client delegate name of `model User`. */
export const USER_MODEL = 'user';

export const USER_PATH = '/users';
export const USER_ME_PATH = '/me';
export const USER_ID_PATH = '/:id';

/**
 * Fields any API response may contain. `passwordHash` is never here (§11); `deletedAt` is left
 * out because reads never return deleted rows.
 */
export const USER_PUBLIC_SELECT = Object.freeze({
  id: true,
  email: true,
  name: true,
  accountType: true,
  country: true,
  state: true,
  city: true,
  address: true,
  postalCode: true,
  countryCode: true,
  phoneNumber: true,
  isActive: true,
  emailVerifiedAt: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
});

/** `?sortBy=` values → Prisma field (the whitelist from §9). */
export const USER_SORTABLE_FIELDS = Object.freeze({
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  name: 'name',
  email: 'email',
  lastLoginAt: 'lastLoginAt',
});

export const USER_DEFAULT_SORT_BY = 'createdAt';

/** Profile fields a user may change on their own account (`PATCH /users/me`). */
export const USER_PROFILE_FIELDS = Object.freeze([
  'name',
  'country',
  'state',
  'city',
  'address',
  'postalCode',
  'countryCode',
  'phoneNumber',
]);

/** Field limits, shared by the joi schemas. They match the column sizes in schema.prisma. */
export const USER_LIMITS = Object.freeze({
  EMAIL_MAX: 255,
  NAME_MAX: 100,
  PASSWORD_MIN: 8,
  /** bcrypt ignores everything past 72 bytes, so longer passwords are rejected, not truncated. */
  PASSWORD_MAX_BYTES: 72,
  REGION_MAX: 100,
  ADDRESS_MAX: 500,
  POSTAL_CODE_MAX: 20,
  SEARCH_MAX: 100,
});

/** `+` and 1-3 digits, no leading zero (ITU E.164 country codes). */
export const COUNTRY_CODE_PATTERN = /^\+[1-9]\d{0,2}$/;
/** National number, digits only. E.164 allows at most 15 digits including the country code. */
export const PHONE_NUMBER_PATTERN = /^\d{4,14}$/;
/** At least one lowercase letter, one uppercase letter and one digit (§14.1). */
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
/** Letters, digits, spaces and hyphens (covers postal codes worldwide). */
export const POSTAL_CODE_PATTERN = /^[\dA-Za-z][\dA-Za-z -]*$/;

export const USER_MESSAGES = Object.freeze({
  FETCHED: 'User fetched successfully',
  LISTED: 'Users fetched successfully',
  CREATED: 'User created successfully',
  UPDATED: 'User updated successfully',
  PROFILE_FETCHED: 'Profile fetched successfully',
  PROFILE_UPDATED: 'Profile updated successfully',
  NOT_FOUND: 'User not found',
  EMAIL_TAKEN: 'Email is already registered',
  CANNOT_DELETE_SELF: 'You cannot delete your own account',
  CANNOT_CHANGE_OWN_ACCESS: 'You cannot change your own account type or active status',
});
