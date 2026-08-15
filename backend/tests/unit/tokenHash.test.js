import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { hashToken } from '../../src/utils/tokenHash.js';

test('hashToken: is deterministic — the same input always produces the same output', () => {
  const token = 'sample.refresh.token';
  assert.equal(hashToken(token), hashToken(token));
});

test('hashToken: different inputs produce different outputs', () => {
  assert.notEqual(hashToken('token-a'), hashToken('token-b'));
});

test('hashToken: matches a plain SHA-256 hex digest of the input', () => {
  const token = 'another.sample.token';
  const expected = createHash('sha256').update(token).digest('hex');
  assert.equal(hashToken(token), expected);
});

test('hashToken: output is a 64-character lowercase hex string', () => {
  const result = hashToken('yet-another-token');
  assert.match(result, /^[0-9a-f]{64}$/);
});
