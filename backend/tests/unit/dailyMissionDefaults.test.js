import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultPriorityFor,
  defaultXpFor,
  buildDefaultTaskRows,
  DEFAULT_ESTIMATED_MINUTES,
} from '../../src/utils/dailyMissionDefaults.js';

test('defaultPriorityFor: DSA is high priority, everything else is medium', () => {
  assert.equal(defaultPriorityFor('dsa'), 'high');
  assert.equal(defaultPriorityFor('development'), 'medium');
  assert.equal(defaultPriorityFor('cs-core'), 'medium');
  assert.equal(defaultPriorityFor('career'), 'medium');
});

test('defaultXpFor: DSA is worth 50 XP, everything else is worth 30 — matches the frontend original 1:1', () => {
  assert.equal(defaultXpFor('dsa'), 50);
  assert.equal(defaultXpFor('development'), 30);
  assert.equal(defaultXpFor('cs-core'), 30);
  assert.equal(defaultXpFor('career'), 30);
});

test('buildDefaultTaskRows: generates one row per suggestion, across every category, in order', () => {
  const categories = [
    { id: 'dsa', suggestions: ['Solve 2 LeetCode problems', 'Revise previous DSA notes'] },
    { id: 'career', suggestions: ['Improve resume/portfolio'] },
  ];
  const missionDate = new Date('2026-07-25T00:00:00.000Z');
  const rows = buildDefaultTaskRows('user-1', categories, missionDate);

  assert.equal(rows.length, 3);
  assert.equal(rows[0].title, 'Solve 2 LeetCode problems');
  assert.equal(rows[0].category, 'dsa');
  assert.equal(rows[0].priority, 'high');
  assert.equal(rows[0].xp, 50);
  assert.equal(rows[0].estimatedMinutes, DEFAULT_ESTIMATED_MINUTES);
  assert.equal(rows[0].isDefault, true);
  assert.equal(rows[0].completed, false);
  assert.equal(rows[0].userId, 'user-1');
  assert.equal(rows[0].missionDate, missionDate);

  assert.equal(rows[2].title, 'Improve resume/portfolio');
  assert.equal(rows[2].category, 'career');
  assert.equal(rows[2].priority, 'medium');
  assert.equal(rows[2].xp, 30);
});

test('buildDefaultTaskRows: a category with no suggestions contributes zero rows', () => {
  const categories = [{ id: 'career', suggestions: [] }];
  const rows = buildDefaultTaskRows('user-1', categories, new Date());
  assert.equal(rows.length, 0);
});

test('buildDefaultTaskRows: tolerates a missing/malformed suggestions field instead of throwing', () => {
  const categories = [{ id: 'career', suggestions: null }, { id: 'dsa' }];
  const rows = buildDefaultTaskRows('user-1', categories, new Date());
  assert.equal(rows.length, 0);
});

test('buildDefaultTaskRows: an empty category list produces an empty task list', () => {
  const rows = buildDefaultTaskRows('user-1', [], new Date());
  assert.deepEqual(rows, []);
});
