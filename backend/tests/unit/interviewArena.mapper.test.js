import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toInterviewArenaResponse,
  mapTopic,
  mapPrepArea,
  mapCompany,
  mapChecklistItem,
  deriveReadiness,
} from '../../src/models/mappers/interviewArena.mapper.js';

test('mapTopic: maps a topic row to its response shape', () => {
  const row = { id: 't1', name: 'Dynamic Programming', status: 'Learning' };
  assert.deepEqual(mapTopic(row), { id: 't1', name: 'Dynamic Programming', status: 'Learning' });
});

test('mapPrepArea: maps a prep area row (with included topics) to the response shape', () => {
  const row = {
    id: 'a1',
    name: 'DSA / Coding',
    icon: 'code2',
    progressCurrent: 58,
    progressTarget: 100,
    topics: [
      { id: 't1', name: 'Arrays & Strings', status: 'Completed' },
      { id: 't2', name: 'Backtracking', status: 'Planned' },
    ],
  };
  const result = mapPrepArea(row);
  assert.equal(result.id, 'a1');
  assert.equal(result.name, 'DSA / Coding');
  assert.equal(result.icon, 'code2');
  assert.deepEqual(result.progress, { current: 58, target: 100 });
  assert.equal(result.topics.length, 2);
  assert.deepEqual(result.topics[0], { id: 't1', name: 'Arrays & Strings', status: 'Completed' });
});

test('mapPrepArea: null icon defaults to null, not undefined', () => {
  const row = { id: 'a1', name: 'System Design', icon: null, progressCurrent: 0, progressTarget: 100, topics: [] };
  assert.equal(mapPrepArea(row).icon, null);
});

test('mapCompany: maps a company row to its response shape', () => {
  const row = { id: 'c1', name: 'Google', status: 'Target' };
  assert.deepEqual(mapCompany(row), { id: 'c1', name: 'Google', status: 'Target' });
});

test('mapChecklistItem: maps a checklist row to its response shape', () => {
  const row = { id: 'ch1', task: 'Update resume', completed: true, userId: 'u1' };
  assert.deepEqual(mapChecklistItem(row), { id: 'ch1', task: 'Update resume', completed: true });
});

test('deriveReadiness: 0 for a fresh user with no preparation areas', () => {
  assert.equal(deriveReadiness([]), 0);
});

test('deriveReadiness: weighted completion ratio across areas, rounded', () => {
  const areas = [
    { progressCurrent: 58, progressTarget: 100 },
    { progressCurrent: 32, progressTarget: 100 },
  ];
  // (58 + 32) / (100 + 100) = 45%
  assert.equal(deriveReadiness(areas), 45);
});

test('deriveReadiness: clamps to 100 even if current somehow exceeds target', () => {
  const areas = [{ progressCurrent: 150, progressTarget: 100 }];
  assert.equal(deriveReadiness(areas), 100);
});

test('deriveReadiness: 0 when every area has a zero target (avoids divide-by-zero)', () => {
  const areas = [{ progressCurrent: 0, progressTarget: 0 }];
  assert.equal(deriveReadiness(areas), 0);
});

test('toInterviewArenaResponse: composes the full view, deriving companiesTargeted/readiness/checklistSummary', () => {
  const stats = { interviewsTakenCurrent: 8, interviewsTakenTarget: 20, problemsSolvedCurrent: 213 };
  const prepAreas = [
    {
      id: 'a1', name: 'DSA / Coding', icon: 'code2', progressCurrent: 60, progressTarget: 100,
      topics: [{ id: 't1', name: 'Arrays', status: 'Completed' }],
    },
    {
      id: 'a2', name: 'System Design', icon: 'network', progressCurrent: 20, progressTarget: 100,
      topics: [],
    },
  ];
  const companies = [
    { id: 'c1', name: 'Google', status: 'Target' },
    { id: 'c2', name: 'Amazon', status: 'Applied' },
  ];
  const checklist = [
    { id: 'ch1', task: 'Update resume', completed: true },
    { id: 'ch2', task: 'Mock interview', completed: false },
    { id: 'ch3', task: 'Research companies', completed: false },
  ];

  const result = toInterviewArenaResponse({ stats, prepAreas, companies, checklist });

  assert.deepEqual(result.overview.mockInterviews, { current: 8, target: 20 });
  assert.equal(result.overview.questionsPracticed, 213);
  assert.equal(result.overview.companiesTargeted, 2);
  // (60 + 20) / (100 + 100) = 40%
  assert.equal(result.overview.readiness, 40);
  assert.equal(result.preparationAreas.length, 2);
  assert.equal(result.targetCompanies.length, 2);
  assert.equal(result.checklist.length, 3);
  assert.deepEqual(result.checklistSummary, { completed: 1, total: 3 });
});

test('toInterviewArenaResponse: zeroed-out empty state for a fresh user (no stats/areas/companies/checklist yet)', () => {
  const result = toInterviewArenaResponse({ stats: null, prepAreas: [], companies: [], checklist: [] });

  assert.deepEqual(result.overview.mockInterviews, { current: 0, target: 0 });
  assert.equal(result.overview.questionsPracticed, 0);
  assert.equal(result.overview.companiesTargeted, 0);
  assert.equal(result.overview.readiness, 0);
  assert.deepEqual(result.preparationAreas, []);
  assert.deepEqual(result.targetCompanies, []);
  assert.deepEqual(result.checklist, []);
  assert.deepEqual(result.checklistSummary, { completed: 0, total: 0 });
});
