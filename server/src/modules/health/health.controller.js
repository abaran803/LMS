import ApiResponse from '#common/utils/ApiResponse.js';

import { HEALTH_MESSAGES } from './health.constants.js';

export default class HealthController {
  /** @param {{ healthService: import('./health.service.js').default }} deps */
  constructor({ healthService }) {
    this.healthService = healthService;
  }

  /** @type {import('express').RequestHandler} */
  getLiveness = (_req, res) => {
    const health = this.healthService.getLiveness();
    return ApiResponse.ok(res, health, HEALTH_MESSAGES.ALIVE);
  };

  /** @type {import('express').RequestHandler} */
  getReadiness = async (_req, res) => {
    const health = await this.healthService.getReadiness();
    return ApiResponse.ok(res, health, HEALTH_MESSAGES.READY);
  };
}
