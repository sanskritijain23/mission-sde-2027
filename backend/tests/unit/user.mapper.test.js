import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toUserResponse } from '../../src/models/mappers/user.mapper.js';

const JOINED_DATE = new Date('2026-01-15T00:00:00.000Z');
const CREATED_AT = new Date('2026-01-15T09:00:00.000Z');
const UPDATED_AT = new Date('2026-08-01T09:00:00.000Z');

function makeUserRow(overrides = {}) {
  return {
    id: 'u1',
    email: 'demo@missionsde.dev',
    passwordHash: '$2b$12$superSecretBcryptHashShouldNeverLeak',
    name: 'Sanskriti Sharma',
    avatarUrl: null,
    title: 'Software Engineer',
    targetRole: 'SDE-2',
    targetCompany: 'Acme',
    joinedDate: JOINED_DATE,
    level: 4,
    xp: 3200,
    xpToNextLevel: 4000,
    streakCurrent: 12,
    streakLongest: 30,
    overallProgress: 62,
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
    ...overrides,
  };
}

test('toUserResponse: never includes passwordHash', () => {
  const result = toUserResponse(makeUserRow());
  assert.equal('passwordHash' in result, false);
});

test('toUserResponse: maps identity and gamification fields through', () => {
  const result = toUserResponse(makeUserRow());
  assert.equal(result.id, 'u1');
  assert.equal(result.email, 'demo@missionsde.dev');
  assert.equal(result.name, 'Sanskriti Sharma');
  assert.equal(result.level, 4);
  assert.equal(result.xp, 3200);
  assert.equal(result.streakCurrent, 12);
});

test('toUserResponse: formats joinedDate as YYYY-MM-DD, not a full timestamp', () => {
  const result = toUserResponse(makeUserRow());
  assert.equal(result.joinedDate, '2026-01-15');
});

test('toUserResponse: formats createdAt/updatedAt as full ISO timestamps', () => {
  const result = toUserResponse(makeUserRow());
  assert.equal(result.createdAt, CREATED_AT.toISOString());
  assert.equal(result.updatedAt, UPDATED_AT.toISOString());
});

test('toUserResponse: nullable optional fields map to null, not undefined', () => {
  const result = toUserResponse(makeUserRow({ avatarUrl: null, title: null, targetRole: null, targetCompany: null }));
  assert.equal(result.avatarUrl, null);
  assert.equal(result.title, null);
  assert.equal(result.targetRole, null);
  assert.equal(result.targetCompany, null);
});

test('toUserResponse: returns null for a null/undefined user', () => {
  assert.equal(toUserResponse(null), null);
  assert.equal(toUserResponse(undefined), null);
});
