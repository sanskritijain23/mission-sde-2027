import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toDevelopmentRoadmapResponse,
  mapItem,
  groupItemsBySection,
  mapProject,
  mapGoal,
  deriveOverallCompletion,
} from '../../src/models/mappers/developmentRoadmap.mapper.js';

test('mapItem: maps a roadmap item row to its response shape', () => {
  const row = { id: 'i1', name: 'React', progressCurrent: 80, progressTarget: 100, status: 'Learning' };
  assert.deepEqual(mapItem(row), {
    id: 'i1',
    name: 'React',
    progress: { current: 80, target: 100 },
    status: 'Learning',
  });
});

test('mapItem: null status defaults to null, not undefined (tools items)', () => {
  const row = { id: 'i1', name: 'Docker', progressCurrent: 40, progressTarget: 100, status: null };
  assert.equal(mapItem(row).status, null);
});

test('groupItemsBySection: splits a flat item list into frontend/backend/tools, preserving order', () => {
  const items = [
    { id: '1', name: 'HTML', section: 'frontend', progressCurrent: 100, progressTarget: 100, status: 'Completed' },
    { id: '2', name: 'Node.js', section: 'backend', progressCurrent: 85, progressTarget: 100, status: 'Completed' },
    { id: '3', name: 'React', section: 'frontend', progressCurrent: 80, progressTarget: 100, status: 'Learning' },
    { id: '4', name: 'Docker', section: 'tools', progressCurrent: 40, progressTarget: 100, status: null },
  ];
  const result = groupItemsBySection(items);

  assert.equal(result.frontendDevelopment.length, 2);
  assert.deepEqual(result.frontendDevelopment.map((i) => i.name), ['HTML', 'React']);
  assert.equal(result.backendDevelopment.length, 1);
  assert.equal(result.backendDevelopment[0].name, 'Node.js');
  assert.equal(result.engineeringTools.length, 1);
  assert.equal(result.engineeringTools[0].name, 'Docker');
});

test('mapProject: maps a project row, defaulting a null stack to null', () => {
  const row = { id: 'p1', name: 'Portfolio', stack: null, status: 'Completed' };
  assert.deepEqual(mapProject(row), { id: 'p1', name: 'Portfolio', stack: null, status: 'Completed' });
});

test('mapGoal: maps a goal row to its response shape', () => {
  const row = { id: 'g1', text: 'Containerize every active project' };
  assert.deepEqual(mapGoal(row), { id: 'g1', text: 'Containerize every active project' });
});

test('deriveOverallCompletion: 0 when there are no items yet', () => {
  assert.equal(deriveOverallCompletion([]), 0);
});

test('deriveOverallCompletion: weighted by target, not a flat average of percentages', () => {
  const items = [
    { progressCurrent: 100, progressTarget: 100 }, // 100%
    { progressCurrent: 0, progressTarget: 300 }, // 0%, but 3x the weight
  ];
  // Flat average would be 50%; weighted by target it's 100 / 400 = 25%.
  assert.equal(deriveOverallCompletion(items), 25);
});

test('toDevelopmentRoadmapResponse: composes the full view and derives overallCompletion from items', () => {
  const items = [
    { id: '1', name: 'HTML', section: 'frontend', progressCurrent: 100, progressTarget: 100, status: 'Completed' },
    { id: '2', name: 'React', section: 'frontend', progressCurrent: 50, progressTarget: 100, status: 'Learning' },
    { id: '3', name: 'Node.js', section: 'backend', progressCurrent: 50, progressTarget: 100, status: 'Learning' },
    { id: '4', name: 'Git', section: 'tools', progressCurrent: 100, progressTarget: 100, status: null },
  ];
  const projects = [{ id: 'p1', name: 'Portfolio', stack: 'Next.js', status: 'Completed' }];
  const goals = [{ id: 'g1', text: 'Ship the roadmap backend' }];

  const result = toDevelopmentRoadmapResponse({ items, projects, goals });

  // (100 + 50 + 50 + 100) / 400 = 75%
  assert.equal(result.overview.overallCompletion, 75);
  assert.equal(typeof result.overview.description, 'string');
  assert.equal(result.frontendDevelopment.length, 2);
  assert.equal(result.backendDevelopment.length, 1);
  assert.equal(result.engineeringTools.length, 1);
  assert.deepEqual(result.projectsBuilt, [{ id: 'p1', name: 'Portfolio', stack: 'Next.js', status: 'Completed' }]);
  assert.deepEqual(result.upcomingGoals, [{ id: 'g1', text: 'Ship the roadmap backend' }]);
});

test('toDevelopmentRoadmapResponse: zeroed-out empty state for a fresh user', () => {
  const result = toDevelopmentRoadmapResponse({ items: [], projects: [], goals: [] });
  assert.equal(result.overview.overallCompletion, 0);
  assert.deepEqual(result.frontendDevelopment, []);
  assert.deepEqual(result.backendDevelopment, []);
  assert.deepEqual(result.engineeringTools, []);
  assert.deepEqual(result.projectsBuilt, []);
  assert.deepEqual(result.upcomingGoals, []);
});
