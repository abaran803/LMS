/**
 * Dev/test seed data (CLAUDE.md §9). Run with `npm run db:seed`.
 *
 * Idempotent: faker gets a fixed seed, so every run produces the same values, and rows are
 * upserted by their unique key. Running it twice leaves the same data, not duplicates.
 * Refuses to run when NODE_ENV=production.
 */
import process from 'node:process';

import { faker } from '@faker-js/faker';

import logger from '#common/utils/logger.js';
import config from '#config/index.js';
import database from '#database/index.js';

/** Same value → same generated data on every run. Change it to get a different data set. */
const FAKER_SEED = 42;
const SAMPLE_COUNT = 20;

/**
 * Builds the random `Sample` rows. `email` is the upsert key, so the row index is added to it
 * to keep it unique even if faker repeats a name.
 * @returns {Array<{ name: string, email: string, score: number, price: string, isActive: boolean }>}
 */
function buildSamples() {
  return Array.from({ length: SAMPLE_COUNT }, (_, index) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const username = faker.internet.username({ firstName, lastName }).toLowerCase();

    return {
      name: `${firstName} ${lastName}`,
      email: `${username}.${index + 1}@example.com`,
      score: faker.number.int({ min: 0, max: 100 }),
      // A string keeps the exact Decimal value (§9: money is never a Float).
      price: faker.commerce.price({ min: 1, max: 500 }),
      isActive: faker.datatype.boolean({ probability: 0.8 }),
    };
  });
}

/**
 * @param {import('#src/generated/prisma/index.js').Prisma.TransactionClient} tx
 * @returns {Promise<number>} number of rows upserted
 */
async function seedSamples(tx) {
  const samples = buildSamples();
  for (const sample of samples) {
    await tx.sample.upsert({
      where: { email: sample.email },
      create: sample,
      update: sample,
    });
  }
  return samples.length;
}

async function main() {
  if (config.isProduction) {
    throw new Error('Seeding is disabled when NODE_ENV=production');
  }

  faker.seed(FAKER_SEED);
  await database.connect();
  try {
    // One transaction: either the whole data set is written or nothing is.
    const samples = await database.transaction(seedSamples);
    logger.info({ samples }, 'Seed complete');
  } finally {
    await database.disconnect();
  }
}

try {
  await main();
} catch (err) {
  logger.fatal({ err }, 'Seed failed');
  // Let pending log writes flush instead of calling process.exit() (§8.1).
  process.exitCode = 1;
}
