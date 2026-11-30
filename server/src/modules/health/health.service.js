import { ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';

import { HEALTH_MESSAGES, HEALTH_STATUS } from './health.constants.js';

/**
 * Liveness and readiness checks. Has no repository: the only dependency it checks is the
 * database, through `Database#isHealthy()`, which never throws.
 */
export default class HealthService {
  /** @param {{ database: import('#database/index.js').Database }} deps */
  constructor({ database }) {
    this.database = database;
  }

  /**
   * Liveness: the process is up and the event loop answers. Checks no dependencies, so an
   * orchestrator never restarts the container just because the DB is down.
   * @returns {{ status: string, uptime: number, timestamp: string }}
   */
  getLiveness() {
    return {
      status: HEALTH_STATUS.OK,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Readiness: every dependency needed to serve traffic answers.
   * @returns {Promise<{ status: string, checks: Record<string, string> }>}
   * @throws {ApiError} 503 `SERVICE_UNAVAILABLE` with `details.checks` when one is down.
   */
  async getReadiness() {
    const isDatabaseUp = await this.database.isHealthy();
    const checks = { database: isDatabaseUp ? HEALTH_STATUS.UP : HEALTH_STATUS.DOWN };

    if (!isDatabaseUp) {
      throw new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, HEALTH_MESSAGES.NOT_READY, {
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        details: { checks },
      });
    }

    return { status: HEALTH_STATUS.OK, checks };
  }
}
