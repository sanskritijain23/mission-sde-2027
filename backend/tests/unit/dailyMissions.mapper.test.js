import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTaskResponse, toTaskListResponse, toCategoryResponse } from '../../src/models/mappers/dailyMissions.mapper.js';

const CREATED_AT = new Date('2026-07-25T09:00:00.000Z');

test('toTaskResponse: maps a default (seeded) task with all fields present', () => {
  const row = {
    id: 't1', title: 'Solve 2 LeetCode problems', category: 'dsa',
    completed: true, isDefault: true, priority: 'high', estimatedMinutes: 60, xp: 50,
    createdAt: CREATED_AT,
  };
  const result = toTaskResponse(row);
  assert.deepEqual(result, {
    id: 't1', title: 'Solve 2 LeetCode problems', category: 'dsa',
    completed: true, isDefault: true, priority: 'high', estimatedMinutes: 60, xp: 50,
    createdAt: '2026-07-25T09:00:00.000Z',
  });
});

test('toTaskResponse: normalizes a user-created task (null priority/estimatedMinutes, 0 xp) to explicit defaults instead of leaving keys undefined', () => {
  const row = {
    id: 't2', title: 'My custom task', category: 'career',
    completed: false, isDefault: false, priority: null, estimatedMinutes: null, xp: 0,
    createdAt: CREATED_AT,
  };
  const result = toTaskResponse(row);
  assert.equal(result.priority, null);
  assert.equal(result.estimatedMinutes, null);
  assert.equal(result.xp, 0);
  // every key is present (not simply absent, matching the frontend's
  // original inconsistent shape) — this is the normalization documented
  // in the mapper's file header.
  assert.deepEqual(
    Object.keys(result).sort(),
    ['category', 'completed', 'createdAt', 'estimatedMinutes', 'id', 'isDefault', 'priority', 'title', 'xp'].sort()
  );
});

test('toTaskResponse: falls back gracefully if xp/priority/estimatedMinutes are undefined rather than explicitly null', () => {
  const row = { id: 't3', title: 'x', category: 'dsa', completed: false, isDefault: false, createdAt: CREATED_AT };
  const result = toTaskResponse(row);
  assert.equal(result.xp, 0);
  assert.equal(result.priority, null);
  assert.equal(result.estimatedMinutes, null);
});

test('toTaskListResponse: maps an array of rows in order', () => {
  const rows = [
    { id: 'a', title: 'A', category: 'dsa', completed: false, isDefault: true, priority: 'high', estimatedMinutes: 60, xp: 50, createdAt: CREATED_AT },
    { id: 'b', title: 'B', category: 'career', completed: true, isDefault: false, priority: null, estimatedMinutes: null, xp: 0, createdAt: CREATED_AT },
  ];
  const result = toTaskListResponse(rows);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'a');
  assert.equal(result[1].id, 'b');
});

test('toCategoryResponse: maps a TaskCategory row, defaulting suggestions to an empty array if missing', () => {
  const row = { id: 'dsa', label: 'DSA', description: 'Data Structures & Algorithms', iconKey: 'code2', color: 'emerald', suggestions: ['Solve 2 problems'] };
  const result = toCategoryResponse(row);
  assert.deepEqual(result.suggestions, ['Solve 2 problems']);

  const rowWithoutSuggestions = { id: 'career', label: 'Career', description: null, iconKey: 'briefcase', color: 'rose', suggestions: null };
  assert.deepEqual(toCategoryResponse(rowWithoutSuggestions).suggestions, []);
});
