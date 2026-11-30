import { Router } from 'express';

import { HEALTH_READY_PATH } from './health.constants.js';

/** @param {import('./health.controller.js').default} controller */
export default function createHealthRouter(controller) {
  const router = Router();
  router.get('/', controller.getLiveness);
  router.get(HEALTH_READY_PATH, controller.getReadiness);
  return router;
}
