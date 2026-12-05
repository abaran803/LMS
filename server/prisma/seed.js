/**
 * Dev/test seed (§9): `npm run db:seed`. Idempotent: existing rows are left untouched.
 *
 * Creates the dev admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. Refuses to run in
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

async function seedAdmin({ service, repository }) {
  const { adminEmail: email, adminPassword: password } = config.seed;
  if (!password) throw new Error('SEED_ADMIN_PASSWORD is not set');

  const { error } = passwordField.label('SEED_ADMIN_PASSWORD').validate(password);
  if (error) throw new Error(error.message);

  if (await repository.findByEmail(email)) {
    logger.info({ email }, 'Seed: admin already exists, skipped');
    return;
  }

  // Verified up front: there is no inbox to click a link in for a dev account.
  await service.create({
    email,
    password,
    name: 'Admin',
    accountType: ACCOUNT_TYPES.ADMIN,
    emailVerifiedAt: new Date(),
  });
  logger.info({ email }, 'Seed: admin created');
}

async function main() {
  if (config.isProduction) throw new Error('The seed must not run in production');
  await seedAdmin(new UserModule());
}

try {
  await main();
} catch (err) {
  logger.error({ err }, 'Seed failed');
  process.exitCode = 1;
} finally {
  await database.disconnect();
}
