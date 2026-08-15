import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../src/utils/ApiError.js';

/**
 * Placeholder unit test — proves the test runner and module resolution
 * work end to end. Real service-layer unit tests (mocking repositories)
 * are Phase 3, once services have real logic to test.
 */
test('ApiError.notFound produces a 404 with the expected code', () => {
  const err = ApiError.notFound('Thing not found');
  assert.equal(err.statusCode, 404);
  assert.equal(err.code, 'NOT_FOUND');
  assert.equal(err.message, 'Thing not found');
});
