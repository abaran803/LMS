import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import App from '#src/app.js';

const UUID_PATTERN = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

describe('app', () => {
  /** @type {import('express').Express} */
  let app;

  beforeEach(() => {
    ({ app } = new App());
  });

  describe('unknown routes', () => {
    it('returns the standard 404 envelope without the query string', async () => {
      const res = await request(app).get('/api/v1/nope?secret=1').expect(404);

      expect(res.body).toEqual({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Route GET /api/v1/nope not found' },
        requestId: res.headers['x-request-id'],
      });
    });

    it('returns 404 for unknown paths outside the API prefix', async () => {
      const res = await request(app).post('/nope').expect(404);

      expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: 'Route POST /nope not found' });
    });
  });

  describe('malformed JSON body', () => {
    it('returns 400 BAD_REQUEST', async () => {
      const res = await request(app)
        .post('/api/v1/anything')
        .set('Content-Type', 'application/json')
        .send('{"broken":')
        .expect(400);

      expect(res.body).toEqual({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Malformed JSON body' },
        requestId: res.headers['x-request-id'],
      });
    });
  });

  describe('request id', () => {
    it('generates a UUID when the client sends none', async () => {
      const res = await request(app).get('/health').expect(200);

      expect(res.headers['x-request-id']).toMatch(UUID_PATTERN);
    });

    it('echoes a valid incoming X-Request-Id', async () => {
      const res = await request(app).get('/nope').set('X-Request-Id', 'client-id_123').expect(404);

      expect(res.headers['x-request-id']).toBe('client-id_123');
      expect(res.body.requestId).toBe('client-id_123');
    });

    it('replaces an invalid incoming X-Request-Id with a UUID', async () => {
      const res = await request(app)
        .get('/health')
        .set('X-Request-Id', 'bad id with spaces')
        .expect(200);

      expect(res.headers['x-request-id']).toMatch(UUID_PATTERN);
    });
  });
});
