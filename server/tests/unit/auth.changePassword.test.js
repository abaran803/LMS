import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import { AUTH_MODULE_MESSAGES } from '#modules/auth/auth.constants.js';
import AuthService from '#modules/auth/auth.service.js';
import { changePasswordBody } from '#modules/auth/auth.validation.js';

const USER_ID = '6f1c1d2e-8a3b-4c5d-9e0f-112233445566';
const SESSION_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e8f7a6b5c4d';
const TX = { tx: true };
const CURRENT = 'OldPassw0rd';
const NEW = 'NewPassw0rd';

describe('changePasswordBody', () => {
  it('accepts a valid body', () => {
    const { error } = changePasswordBody.validate({ currentPassword: CURRENT, newPassword: NEW });
    expect(error).toBeUndefined();
  });

  it('rejects a new password equal to the current one', () => {
    const { error } = changePasswordBody.validate({
      currentPassword: CURRENT,
      newPassword: CURRENT,
    });
    expect(error.message).toBe(AUTH_MODULE_MESSAGES.PASSWORD_UNCHANGED);
  });

  it('applies the password rules to the new password only', () => {
    expect(changePasswordBody.validate({ currentPassword: 'weak', newPassword: NEW }).error).toBe(
      undefined,
    );
    expect(
      changePasswordBody.validate({ currentPassword: CURRENT, newPassword: 'weakpass' }).error,
    ).toBeDefined();
  });

  it('requires both fields', () => {
    expect(changePasswordBody.validate({ newPassword: NEW }).error).toBeDefined();
    expect(changePasswordBody.validate({ currentPassword: CURRENT }).error).toBeDefined();
  });
});

describe('AuthService.changePassword', () => {
  let userRepository;
  let hashService;
  let refreshTokenRepository;
  let service;

  beforeEach(() => {
    userRepository = {
      findByIdWithPassword: vi.fn().mockResolvedValue({
        id: USER_ID,
        isActive: true,
        passwordHash: 'old-hash',
      }),
      updatePassword: vi.fn().mockResolvedValue({ id: USER_ID }),
    };
    hashService = {
      compare: vi.fn().mockResolvedValue(true),
      hash: vi.fn().mockResolvedValue('new-hash'),
    };
    refreshTokenRepository = { revokeAllForUser: vi.fn().mockResolvedValue(1) };
    service = new AuthService({
      userService: {},
      userRepository,
      refreshTokenRepository,
      hashService,
      tokenService: {},
      database: { transaction: (fn) => fn(TX) },
    });
  });

  const change = () =>
    service.changePassword(
      { id: USER_ID, sessionId: SESSION_ID },
      { currentPassword: CURRENT, newPassword: NEW },
    );

  it('stores the hash of the new password', async () => {
    await expect(change()).resolves.toBeUndefined();
    expect(hashService.compare).toHaveBeenCalledWith(CURRENT, 'old-hash');
    expect(hashService.hash).toHaveBeenCalledWith(NEW);
    expect(userRepository.updatePassword).toHaveBeenCalledWith(USER_ID, 'new-hash', TX);
    expect(refreshTokenRepository.revokeAllForUser).toHaveBeenCalledWith(
      USER_ID,
      { exceptFamilyId: SESSION_ID },
      TX,
    );
  });

  it('rejects a wrong current password with 400 and changes nothing', async () => {
    hashService.compare.mockResolvedValue(false);
    await expect(change()).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: AUTH_MODULE_MESSAGES.INCORRECT_CURRENT_PASSWORD,
    });
    expect(userRepository.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects an inactive account with 403', async () => {
    userRepository.findByIdWithPassword.mockResolvedValue({
      id: USER_ID,
      isActive: false,
      passwordHash: 'old-hash',
    });
    await expect(change()).rejects.toMatchObject({ statusCode: HTTP_STATUS.FORBIDDEN });
    expect(hashService.compare).not.toHaveBeenCalled();
  });

  it('rejects a deleted account with 401 TOKEN_INVALID', async () => {
    userRepository.findByIdWithPassword.mockResolvedValue(null);
    await expect(change()).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.TOKEN_INVALID,
    });
  });

  it('rejects with 401 when the account is deleted before the update', async () => {
    userRepository.updatePassword.mockResolvedValue(null);
    await expect(change()).rejects.toMatchObject({ statusCode: HTTP_STATUS.UNAUTHORIZED });
  });
});
