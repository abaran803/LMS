/**
 * OpenAPI docs of the health probes (`health.routes.js`). Mounted at the root, outside
 * `API_PREFIX`: no rate limit, no token. Keep in sync with `HealthService`.
 */
import { ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import { DOCS_AUTH, errorCase, operation, successResponse } from '#common/docs/openapi.helper.js';

import { HEALTH_MESSAGES, HEALTH_READY_PATH, HEALTH_STATUS } from './health.constants.js';

const CHECKS_SCHEMA = {
  type: 'object',
  required: ['database'],
  properties: {
    database: { type: 'string', enum: [HEALTH_STATUS.UP, HEALTH_STATUS.DOWN] },
  },
};

export default Object.freeze({
  tag: {
    name: 'Health',
    description: 'Liveness and readiness probes for load balancers and orchestrators.',
  },
  paths: {
    '/': {
      get: operation({
        summary: 'Liveness',
        description: 'Answers while the process is up. Checks no dependency.',
        auth: DOCS_AUTH.NONE,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The process is alive.',
            message: HEALTH_MESSAGES.ALIVE,
            dataSchema: {
              type: 'object',
              required: ['status', 'uptime', 'timestamp'],
              properties: {
                status: { type: 'string', enum: [HEALTH_STATUS.OK] },
                uptime: { type: 'number', description: 'Process uptime in seconds.' },
                timestamp: { type: 'string', format: 'date-time' },
              },
            },
            data: { status: HEALTH_STATUS.OK, uptime: 12.3, timestamp: '2026-12-06T10:00:00.000Z' },
          }),
        },
      }),
    },
    [HEALTH_READY_PATH]: {
      get: operation({
        summary: 'Readiness',
        description: 'Ready to serve traffic: the database answers.',
        auth: DOCS_AUTH.NONE,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Every dependency is up.',
            message: HEALTH_MESSAGES.READY,
            dataSchema: {
              type: 'object',
              required: ['status', 'checks'],
              properties: {
                status: { type: 'string', enum: [HEALTH_STATUS.OK] },
                checks: CHECKS_SCHEMA,
              },
            },
            data: { status: HEALTH_STATUS.OK, checks: { database: HEALTH_STATUS.UP } },
          }),
        },
        errors: [
          errorCase(
            HTTP_STATUS.SERVICE_UNAVAILABLE,
            ERROR_CODES.SERVICE_UNAVAILABLE,
            HEALTH_MESSAGES.NOT_READY,
            'The database does not answer',
            { checks: { database: HEALTH_STATUS.DOWN } },
          ),
        ],
      }),
    },
  },
});
