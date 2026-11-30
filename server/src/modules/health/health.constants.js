/**
 * Health module constants. The mount path itself is `HEALTH_PATH` (#common/constants), shared
 * with `requestLogger`, which skips these routes.
 */

/** Sub-path of the readiness probe, under `HEALTH_PATH`. */
export const HEALTH_READY_PATH = '/ready';

/** Overall and per-dependency states reported by the probes. */
export const HEALTH_STATUS = Object.freeze({
  OK: 'ok',
  UP: 'up',
  DOWN: 'down',
});

export const HEALTH_MESSAGES = Object.freeze({
  ALIVE: 'Service is alive',
  READY: 'Service is ready',
  NOT_READY: 'Service is not ready',
});
