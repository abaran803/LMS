/**
 * Dev/test seed (§9): `npm run db:seed`. Idempotent: existing rows are left untouched.
 *
 * Creates the dev admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, and a dev `user` account
 * from `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` when that password is set. Refuses to run in
 * production. Goes through the user module's service, so the password is hashed and validated
 * the same way as in the API.
 */
import process from 'node:process';

import { ACCOUNT_TYPES } from '#common/constants/index.js';
import logger from '#common/utils/logger.js';
import config from '#config/index.js';
import database from '#database/index.js';
import { passwordField } from '#modules/user/user.validation.js';
import UserModule from '#modules/user/user.module.js';

/**
 * Creates one verified dev account, unless its email already exists.
 * @param {{ service: object, repository: object }} userModule
 * @param {{ email: string, password: string, passwordVar: string, name: string,
 *   accountType: string }} account
 */
async function seedAccount(
  { service, repository },
  { email, password, passwordVar, name, accountType },
) {
  const { error } = passwordField.label(passwordVar).validate(password);
  if (error) throw new Error(error.message);

  if (await repository.findByEmail(email)) {
    logger.info({ email }, `Seed: ${accountType} already exists, skipped`);
    return;
  }

  // Verified up front: there is no inbox to click a link in for a dev account.
  await service.create({ email, password, name, accountType, emailVerifiedAt: new Date() });
  logger.info({ email }, `Seed: ${accountType} created`);
}

async function main() {
  if (config.isProduction) throw new Error('The seed must not run in production');

  const { adminEmail, adminPassword, userEmail, userPassword } = config.seed;
  if (!adminPassword) throw new Error('SEED_ADMIN_PASSWORD is not set');

  const userModule = new UserModule();
  await seedAccount(userModule, {
    email: adminEmail,
    password: adminPassword,
    passwordVar: 'SEED_ADMIN_PASSWORD',
    name: 'Admin',
    accountType: ACCOUNT_TYPES.ADMIN,
  });

  if (userPassword) {
    await seedAccount(userModule, {
      email: userEmail,
      password: userPassword,
      passwordVar: 'SEED_USER_PASSWORD',
      name: 'Test User',
      accountType: ACCOUNT_TYPES.USER,
    });
  }
}

try {
  await main();
} catch (err) {
  logger.error({ err }, 'Seed failed');
  process.exitCode = 1;
} finally {
  await database.disconnect();
}
