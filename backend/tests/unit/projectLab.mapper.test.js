import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toProjectResponse,
  toProjectListResponse,
  toLearningStackItemResponse,
  toProjectLabResponse,
} from '../../src/models/mappers/projectLab.mapper.js';

const CREATED_AT = new Date('2026-07-25T09:00:00.000Z');
const UPDATED_AT = new Date('2026-07-26T09:00:00.000Z');

function makeTechLink(name, order, techId = name) {
  return { order, technology: { id: techId, name } };
}

test('toProjectResponse: orders tech by the `order` column regardless of input array order', () => {
  const row = {
    id: 'p1', title: 'Mission SDE', description: 'A project', status: 'Building',
    progressCurrent: 40, progressTarget: 100,
    technologies: [makeTechLink('PostgreSQL', 2), makeTechLink('React', 0), makeTechLink('Node.js', 1)],
    githubUrl: null, liveUrl: null, isFeatured: false,
    version: null, currentSprint: null, nextMilestone: null,
    createdAt: CREATED_AT, updatedAt: UPDATED_AT,
  };
  const result = toProjectResponse(row);
  assert.deepEqual(result.tech, ['React', 'Node.js', 'PostgreSQL']);
});

test('toProjectResponse: maps absent github/live URLs to null, never a placeholder', () => {
  const row = {
    id: 'p2', title: 'X', description: null, status: 'Planned',
    progressCurrent: 0, progressTarget: 100, technologies: [],
    githubUrl: null, liveUrl: null, isFeatured: false,
    version: null, currentSprint: null, nextMilestone: null,
    createdAt: CREATED_AT, updatedAt: UPDATED_AT,
  };
  const result = toProjectResponse(row);
  assert.equal(result.githubUrl, null);
  assert.equal(result.liveUrl, null);
  assert.notEqual(result.githubUrl, '#');
});

test('toProjectResponse: nests progressCurrent/progressTarget under `progress`', () => {
  const row = {
    id: 'p3', title: 'X', description: null, status: 'Completed',
    progressCurrent: 100, progressTarget: 100, technologies: [],
    githubUrl: 'https://github.com/demo/x', liveUrl: 'https://x.dev', isFeatured: true,
    version: 'v1.0.0', currentSprint: null, nextMilestone: null,
    createdAt: CREATED_AT, updatedAt: UPDATED_AT,
  };
  const result = toProjectResponse(row);
  assert.deepEqual(result.progress, { current: 100, target: 100 });
  assert.equal(result.isFeatured, true);
});

test('toProjectListResponse: maps an array of rows in order', () => {
  const rows = [
    { id: 'a', title: 'A', description: null, status: 'Planned', progressCurrent: 0, progressTarget: 100, technologies: [], githubUrl: null, liveUrl: null, isFeatured: false, version: null, currentSprint: null, nextMilestone: null, createdAt: CREATED_AT, updatedAt: UPDATED_AT },
    { id: 'b', title: 'B', description: null, status: 'Planned', progressCurrent: 0, progressTarget: 100, technologies: [], githubUrl: null, liveUrl: null, isFeatured: false, version: null, currentSprint: null, nextMilestone: null, createdAt: CREATED_AT, updatedAt: UPDATED_AT },
  ];
  const result = toProjectListResponse(rows);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'a');
  assert.equal(result[1].id, 'b');
});

test('toLearningStackItemResponse: maps id/name only', () => {
  const result = toLearningStackItemResponse({ id: 'l1', name: 'Rust', userId: 'u1', order: 0, createdAt: CREATED_AT });
  assert.deepEqual(result, { id: 'l1', name: 'Rust' });
});

test('toProjectLabResponse: composes projects and learningStack into one view', () => {
  const result = toProjectLabResponse({
    projects: [],
    learningStack: [{ id: 'l1', name: 'Rust', userId: 'u1', order: 0, createdAt: CREATED_AT }],
  });
  assert.deepEqual(result.projects, []);
  assert.deepEqual(result.learningStack, [{ id: 'l1', name: 'Rust' }]);
});
