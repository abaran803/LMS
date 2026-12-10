// Mirrors the server's `USER_LIMITS` and patterns (server/src/modules/user/user.constants.js):
// change both together. The form schemas in `@schemas/userSchemas.js` use them.

export const USER_LIMITS = Object.freeze({
  EMAIL_MAX: 255,
  NAME_MAX: 100,
  PASSWORD_MIN: 8,
  // bcrypt ignores everything past 72 bytes, so the server rejects longer passwords.
  PASSWORD_MAX_BYTES: 72,
  REGION_MAX: 100,
  ADDRESS_MAX: 500,
  POSTAL_CODE_MAX: 20,
});

/** `+` and 1-3 digits, no leading zero (ITU E.164 country codes). */
export const COUNTRY_CODE_PATTERN = /^\+[1-9]\d{0,2}$/;
/** National number, digits only. */
export const PHONE_NUMBER_PATTERN = /^\d{4,14}$/;
/** At least one lowercase letter, one uppercase letter and one digit. */
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
/** Letters, digits, spaces and hyphens. */
export const POSTAL_CODE_PATTERN = /^[\dA-Za-z][\dA-Za-z -]*$/;
