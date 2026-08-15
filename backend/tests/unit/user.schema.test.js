import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateUserProfileSchema, changePasswordSchema } from '../../src/validation/user.schema.js';

test('updateUserProfileSchema: rejects a whitespace-only name', () => {
  const result = updateUserProfileSchema.safeParse({ name: '   ' });
  assert.equal(result.success, false);
});

test('updateUserProfileSchema: trims a valid name', () => {
  const result = updateUserProfileSchema.safeParse({ name: '  Ada Lovelace  ' });
  assert.equal(result.success, true);
  assert.equal(result.data.name, 'Ada Lovelace');
});

test('updateUserProfileSchema: normalizes email the same way Auth does (trim + lowercase)', () => {
  const result = updateUserProfileSchema.safeParse({ email: '  Foo@Bar.com  ' });
  assert.equal(result.success, true);
  assert.equal(result.data.email, 'foo@bar.com');
});

test('updateUserProfileSchema: rejects an empty payload', () => {
  const result = updateUserProfileSchema.safeParse({});
  assert.equal(result.success, false);
});

test('updateUserProfileSchema: rejects a malformed joinedDate', () => {
  const result = updateUserProfileSchema.safeParse({ joinedDate: '15-01-2026' });
  assert.equal(result.success, false);
});

test('updateUserProfileSchema: accepts an ISO joinedDate', () => {
  const result = updateUserProfileSchema.safeParse({ joinedDate: '2026-01-15' });
  assert.equal(result.success, true);
});

test('updateUserProfileSchema: never allows mass-assigning a security field like passwordHash', () => {
  const result = updateUserProfileSchema.safeParse({ name: 'Ada', passwordHash: 'hacked' });
  assert.equal(result.success, true);
  assert.equal('passwordHash' in result.data, false);
});

test('changePasswordSchema: requires a non-empty current password', () => {
  const result = changePasswordSchema.safeParse({ currentPassword: '', newPassword: 'longenough' });
  assert.equal(result.success, false);
});

test('changePasswordSchema: enforces the same 8-char minimum as registration', () => {
  const result = changePasswordSchema.safeParse({ currentPassword: 'old-pass', newPassword: 'short' });
  assert.equal(result.success, false);
});

test('changePasswordSchema: accepts a valid current/new password pair', () => {
  const result = changePasswordSchema.safeParse({ currentPassword: 'old-pass', newPassword: 'new-strong-password' });
  assert.equal(result.success, true);
});
