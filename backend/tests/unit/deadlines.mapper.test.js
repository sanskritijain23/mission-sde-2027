import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDeadlineResponse, toDeadlineListResponse } from '../../src/models/mappers/deadlines.mapper.js';

// Fixed reference "today" so daysRemaining/overdue results are deterministic.
const TODAY = new Date('2026-08-13T00:00:00.000Z');

function row(overrides = {}) {
  return {
    id: 'd1',
    userId: 'user-1',
    title: 'Complete Mission SDE Dashboard',
    date: new Date('2026-08-20T00:00:00.000Z'),
    category: 'Project',
    type: 'goal',
    priority: 'high',
    linkedGoalId: null,
    createdAt: TODAY,
    ...overrides,
  };
}

test('toDeadlineResponse: maps a raw row into the frontend-facing shape', () => {
  const result = toDeadlineResponse(row(), TODAY);
  assert.deepEqual(result, {
    id: 'd1',
    title: 'Complete Mission SDE Dashboard',
    category: 'Project',
    type: 'goal',
    date: '2026-08-20',
    daysRemaining: 7,
    priority: 'high',
    linkedGoalId: null,
  });
});

test('toDeadlineResponse: only carries the frontend-facing keys, no internal fields leak through', () => {
  const result = toDeadlineResponse(row(), TODAY);
  assert.deepEqual(
    Object.keys(result).sort(),
    ['category', 'date', 'daysRemaining', 'id', 'linkedGoalId', 'priority', 'title', 'type'].sort()
  );
});

test('toDeadlineResponse: daysRemaining is 0 for a deadline due today', () => {
  const result = toDeadlineResponse(row({ date: TODAY }), TODAY);
  assert.equal(result.daysRemaining, 0);
});

test('toDeadlineResponse: daysRemaining is negative for an overdue deadline, not persisted separately as an "overdue" flag', () => {
  const result = toDeadlineResponse(row({ date: new Date('2026-08-01T00:00:00.000Z') }), TODAY);
  assert.equal(result.daysRemaining, -12);
});

test('toDeadlineResponse: preserves null category/type/priority/linkedGoalId as-is', () => {
  const result = toDeadlineResponse(row({ category: null, type: null, priority: null, linkedGoalId: null }), TODAY);
  assert.equal(result.category, null);
  assert.equal(result.type, null);
  assert.equal(result.priority, null);
  assert.equal(result.linkedGoalId, null);
});

test('toDeadlineListResponse: sorts rows by due date ascending, overdue dates first', () => {
  const rows = [
    row({ id: 'far', date: new Date('2026-09-01T00:00:00.000Z') }),
    row({ id: 'overdue', date: new Date('2026-08-01T00:00:00.000Z') }),
    row({ id: 'soon', date: new Date('2026-08-14T00:00:00.000Z') }),
  ];
  const result = toDeadlineListResponse(rows, TODAY);
  assert.deepEqual(result.map((d) => d.id), ['overdue', 'soon', 'far']);
});

test('toDeadlineListResponse: does not mutate the input array order', () => {
  const rows = [
    row({ id: 'b', date: new Date('2026-09-01T00:00:00.000Z') }),
    row({ id: 'a', date: new Date('2026-08-14T00:00:00.000Z') }),
  ];
  toDeadlineListResponse(rows, TODAY);
  assert.deepEqual(rows.map((r) => r.id), ['b', 'a']);
});

test('toDeadlineListResponse: maps every row through toDeadlineResponse with the same reference date', () => {
  const rows = [row({ id: 'x', date: new Date('2026-08-20T00:00:00.000Z') })];
  const result = toDeadlineListResponse(rows, TODAY);
  assert.equal(result.length, 1);
  assert.equal(result[0].daysRemaining, 7);
});
