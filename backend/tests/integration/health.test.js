import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../../src/app.js';

/**
 * Placeholder integration test — boots the real Express app (no DB
 * connection required for this one) and hits the unversioned /health
 * endpoint. Real route-level integration tests against a test database
 * are Phase 3.
 */
test('GET /health returns 200 and an ok status', async () => {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const response = await fetch(`http://localhost:${port}/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');

  await new Promise((resolve) => server.close(resolve));
});
