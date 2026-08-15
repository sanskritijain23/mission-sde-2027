import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { developmentRoadmapRepository } from '../../src/repositories/developmentRoadmap.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for GET /api/v1/development-roadmap — exercises
 * the full pipeline (HTTP -> auth -> controller -> service -> repository
 * -> mapper -> response envelope) without requiring a live database.
 * developmentRoadmapRepository is a plain exported singleton object, so
 * its methods are swapped for an in-memory fake directly (same technique
 * used in tests/integration/csCore.test.js).
 */

const USER_ID = 'user-1';

function makeInMemoryStore() {
  return {
    items: [],
    projects: [],
    goals: [],
    async findItemsByUserId(userId) {
      return this.items.filter((i) => i.userId === userId);
    },
    async findProjectsByUserId(userId) {
      return this.projects.filter((p) => p.userId === userId);
    },
    async findGoalsByUserId(userId) {
      return this.goals.filter((g) => g.userId === userId);
    },
    async updateItemForUser(userId, id, data) {
      const item = this.items.find((i) => i.id === id && i.userId === userId);
      if (!item) return null;
      Object.assign(item, data);
      return item;
    },
    async findProjectByNameForUser(userId, name) {
      return this.projects.find((p) => p.userId === userId && p.name === name) ?? null;
    },
    async createProject(userId, data) {
      const row = { id: '33333333-3333-3333-3333-333333333333', userId, ...data };
      this.projects.push(row);
      return row;
    },
    async updateProjectForUser(userId, id, data) {
      const project = this.projects.find((p) => p.id === id && p.userId === userId);
      if (!project) return null;
      Object.assign(project, data);
      return project;
    },
    async deleteProjectForUser(userId, id) {
      const before = this.projects.length;
      this.projects = this.projects.filter((p) => !(p.id === id && p.userId === userId));
      return this.projects.length < before;
    },
    async createGoal(userId, data) {
      const row = { id: '44444444-4444-4444-4444-444444444444', userId, ...data };
      this.goals.push(row);
      return row;
    },
    async updateGoalForUser(userId, id, data) {
      const goal = this.goals.find((g) => g.id === id && g.userId === userId);
      if (!goal) return null;
      Object.assign(goal, data);
      return goal;
    },
    async deleteGoalForUser(userId, id) {
      const before = this.goals.length;
      this.goals = this.goals.filter((g) => !(g.id === id && g.userId === userId));
      return this.goals.length < before;
    },
  };
}

function stubRepository() {
  const originals = { ...developmentRoadmapRepository };
  const store = makeInMemoryStore();
  Object.assign(developmentRoadmapRepository, {
    findItemsByUserId: store.findItemsByUserId.bind(store),
    findProjectsByUserId: store.findProjectsByUserId.bind(store),
    findGoalsByUserId: store.findGoalsByUserId.bind(store),
    updateItemForUser: store.updateItemForUser.bind(store),
    findProjectByNameForUser: store.findProjectByNameForUser.bind(store),
    createProject: store.createProject.bind(store),
    updateProjectForUser: store.updateProjectForUser.bind(store),
    deleteProjectForUser: store.deleteProjectForUser.bind(store),
    createGoal: store.createGoal.bind(store),
    updateGoalForUser: store.updateGoalForUser.bind(store),
    deleteGoalForUser: store.deleteGoalForUser.bind(store),
  });
  return { restore: () => Object.assign(developmentRoadmapRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/development-roadmap`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/development-roadmap returns a well-formed empty view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.overview.overallCompletion, 0);
    assert.deepEqual(body.data.frontendDevelopment, []);
    assert.deepEqual(body.data.backendDevelopment, []);
    assert.deepEqual(body.data.engineeringTools, []);
    assert.deepEqual(body.data.projectsBuilt, []);
    assert.deepEqual(body.data.upcomingGoals, []);
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/development-roadmap: overallCompletion is derived from items, not a stored counter', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.items = [
      { id: 'i1', userId: USER_ID, section: 'frontend', name: 'HTML', progressCurrent: 100, progressTarget: 100, status: 'Completed' },
      { id: 'i2', userId: USER_ID, section: 'frontend', name: 'React', progressCurrent: 0, progressTarget: 100, status: 'Planned' },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    // 100/200 = 50%, proving it's computed from item rows rather than a
    // hardcoded/stale counter.
    assert.equal(body.data.overview.overallCompletion, 50);
    assert.equal(body.data.frontendDevelopment.length, 2);
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/development-roadmap: items are grouped into the correct section', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.items = [
      { id: 'i1', userId: USER_ID, section: 'frontend', name: 'React', progressCurrent: 50, progressTarget: 100, status: 'Learning' },
      { id: 'i2', userId: USER_ID, section: 'backend', name: 'Node.js', progressCurrent: 80, progressTarget: 100, status: 'Learning' },
      { id: 'i3', userId: USER_ID, section: 'tools', name: 'Docker', progressCurrent: 40, progressTarget: 100, status: null },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.frontendDevelopment.length, 1);
    assert.equal(body.data.frontendDevelopment[0].name, 'React');
    assert.equal(body.data.backendDevelopment.length, 1);
    assert.equal(body.data.backendDevelopment[0].name, 'Node.js');
    assert.equal(body.data.engineeringTools.length, 1);
    assert.equal(body.data.engineeringTools[0].name, 'Docker');
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/development-roadmap: only this user\'s items/projects/goals are ever returned', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.items = [
      { id: 'i1', userId: USER_ID, section: 'frontend', name: 'React', progressCurrent: 50, progressTarget: 100, status: 'Learning' },
      { id: 'i2', userId: 'someone-else', section: 'frontend', name: 'Vue', progressCurrent: 90, progressTarget: 100, status: 'Completed' },
    ];
    store.projects = [
      { id: 'p1', userId: USER_ID, name: 'Mine', stack: 'React', status: 'Completed' },
      { id: 'p2', userId: 'someone-else', name: 'Not mine', stack: 'Vue', status: 'Completed' },
    ];
    store.goals = [
      { id: 'g1', userId: USER_ID, text: 'My goal' },
      { id: 'g2', userId: 'someone-else', text: 'Not mine' },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.frontendDevelopment.length, 1);
    assert.equal(body.data.frontendDevelopment[0].name, 'React');
    assert.equal(body.data.projectsBuilt.length, 1);
    assert.equal(body.data.projectsBuilt[0].name, 'Mine');
    assert.equal(body.data.upcomingGoals.length, 1);
    assert.equal(body.data.upcomingGoals[0].text, 'My goal');
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/development-roadmap requires authentication', async () => {
  const { restore } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 401);
  } finally {
    restore();
    await close();
  }
});

test('Development Roadmap item update, project CRUD, goal CRUD, and ownership isolation', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const itemId = '11111111-1111-1111-1111-111111111111';
    const projectId = '22222222-2222-2222-2222-222222222222';
    const goalId = '55555555-5555-5555-5555-555555555555';
    store.items = [{ id: itemId, userId: USER_ID, section: 'frontend', name: 'React', progressCurrent: 10, progressTarget: 100, status: 'Learning' }];
    store.projects = [{ id: projectId, userId: USER_ID, name: 'Portfolio', stack: 'React', status: 'Building' }];
    store.goals = [{ id: goalId, userId: USER_ID, text: 'Ship auth' }];

    let response = await fetch(`${baseUrl}/items/${itemId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 60, status: 'Completed' }),
    });
    let body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.progress.current, 60);
    assert.equal(body.data.status, 'Completed');

    response = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'API Gateway', stack: 'Node.js', status: 'Planned' }),
    });
    assert.equal(response.status, 201);

    response = await fetch(`${baseUrl}/projects/${projectId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Completed');

    response = await fetch(`${baseUrl}/goals`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Learn Docker' }),
    });
    assert.equal(response.status, 201);

    response = await fetch(`${baseUrl}/goals/${goalId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Ship dashboard' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.text, 'Ship dashboard');

    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    response = await fetch(`${baseUrl}/projects/${projectId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Planned' }),
    });
    assert.equal(response.status, 404);

    response = await fetch(`${baseUrl}/projects/${projectId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
    response = await fetch(`${baseUrl}/goals/${goalId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
  } finally {
    restore();
    await close();
  }
});
