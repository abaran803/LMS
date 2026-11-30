import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import database from '#database/index.js';
import App from '#src/app.js';

describe('health endpoints', () => {
  /** @type {import('express').Express} */
  let app;

  beforeEach(() => {
    ({ app } = new App());
  });

  describe('GET /health', () => {
    it('returns 200 with the liveness data and never checks the database', async () => {
      const isHealthy = vi.spyOn(database, 'isHealthy');

      const res = await request(app).get('/health').expect(200);

      expect(res.body).toMatchObject({
        success: true,
        message: 'Service is alive',
        data: { status: 'ok', uptime: expect.any(Number), timestamp: expect.any(String) },
      });
      expect(new Date(res.body.data.timestamp).toISOString()).toBe(res.body.data.timestamp);
      expect(isHealthy).not.toHaveBeenCalled();
    });
  });

  describe('GET /health/ready', () => {
    it('returns 200 when the database is up', async () => {
      vi.spyOn(database, 'isHealthy').mockResolvedValue(true);

      const res = await request(app).get('/health/ready').expect(200);

      expect(res.body).toMatchObject({
        success: true,
        message: 'Service is ready',
        data: { status: 'ok', checks: { database: 'up' } },
      });
    });

    it('returns 503 SERVICE_UNAVAILABLE when the database is down', async () => {
      vi.spyOn(database, 'isHealthy').mockResolvedValue(false);

      const res = await request(app).get('/health/ready').expect(503);

      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Service is not ready',
          details: { checks: { database: 'down' } },
        },
        requestId: expect.any(String),
      });
    });
  });
});
