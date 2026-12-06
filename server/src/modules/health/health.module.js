import { HEALTH_PATH } from '#common/constants/index.js';
import sharedDatabase from '#database/index.js';

import HealthController from './health.controller.js';
import healthDocs from './health.docs.js';
import createHealthRouter from './health.routes.js';
import HealthService from './health.service.js';

/** Unversioned infrastructure probes (§10), mounted at the root by the registry. */
export default class HealthModule {
  path = HEALTH_PATH;

  /** @param {{ database?: import('#database/index.js').Database }} [deps] */
  constructor({ database = sharedDatabase } = {}) {
    this.service = new HealthService({ database });
    this.controller = new HealthController({ healthService: this.service });
    this.router = createHealthRouter(this.controller);
    this.docs = healthDocs;
  }
}
