import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { interviewArenaRepository } from '../../src/repositories/interviewArena.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for /api/v1/interview-arena — exercises the full
 * pipeline (HTTP -> auth -> controller -> service -> repository -> mapper
 * -> response envelope) without requiring a live database.
 * interviewArenaRepository is a plain exported singleton object, so its
 * methods are swapped for an in-memory fake directly (same technique used
 * in tests/integration/csCore.test.js and dailyMissions.test.js).
 */

const USER_ID = 'user-1';

function makeInMemoryStore() {
  return {
    stats: {},
    prepAreas: [],
    companies: [],
    checklist: [],
    async findStatsByUserId(userId) {
      return this.stats[userId] ?? null;
    },
    async findPrepAreasByUserId(userId) {
      return this.prepAreas.filter((a) => a.userId === userId);
    },
    async findCompaniesByUserId(userId) {
      return this.companies.filter((c) => c.userId === userId);
    },
    async findChecklistByUserId(userId) {
      return this.checklist.filter((c) => c.userId === userId);
    },
    async updateChecklistItemForUser(userId, id, data) {
      const item = this.checklist.find((c) => c.id === id && c.userId === userId);
      if (!item) return null;
      Object.assign(item, data);
      return item;
    },
    async updatePrepTopicStatusForUser(userId, id, status) {
      for (const area of this.prepAreas) {
        if (area.userId !== userId) continue;
        const topic = area.topics.find((t) => t.id === id);
        if (topic) {
          topic.status = status;
          return topic;
        }
      }
      return null;
    },
    async updatePrepAreaForUser(userId, id, data) {
      const area = this.prepAreas.find((a) => a.id === id && a.userId === userId);
      if (!area) return null;
      Object.assign(area, data);
      return area;
    },
    async findCompanyByNameForUser(userId, name) {
      return this.companies.find((c) => c.userId === userId && c.name === name) ?? null;
    },
    async createCompany(userId, data) {
      const row = { id: '33333333-3333-3333-3333-333333333333', userId, ...data };
      this.companies.push(row);
      return row;
    },
    async updateCompanyForUser(userId, id, data) {
      const company = this.companies.find((c) => c.id === id && c.userId === userId);
      if (!company) return null;
      Object.assign(company, data);
      return company;
    },
    async deleteCompanyForUser(userId, id) {
      const before = this.companies.length;
      this.companies = this.companies.filter((c) => !(c.id === id && c.userId === userId));
      return this.companies.length < before;
    },
  };
}

function stubRepository() {
  const originals = { ...interviewArenaRepository };
  const store = makeInMemoryStore();
  Object.assign(interviewArenaRepository, {
    findStatsByUserId: store.findStatsByUserId.bind(store),
    findPrepAreasByUserId: store.findPrepAreasByUserId.bind(store),
    findCompaniesByUserId: store.findCompaniesByUserId.bind(store),
    findChecklistByUserId: store.findChecklistByUserId.bind(store),
    updateChecklistItemForUser: store.updateChecklistItemForUser.bind(store),
    updatePrepTopicStatusForUser: store.updatePrepTopicStatusForUser.bind(store),
    updatePrepAreaForUser: store.updatePrepAreaForUser.bind(store),
    findCompanyByNameForUser: store.findCompanyByNameForUser.bind(store),
    createCompany: store.createCompany.bind(store),
    updateCompanyForUser: store.updateCompanyForUser.bind(store),
    deleteCompanyForUser: store.deleteCompanyForUser.bind(store),
  });
  return { restore: () => Object.assign(interviewArenaRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/interview-arena`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/interview-arena returns a well-formed empty view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.overview.mockInterviews, { current: 0, target: 0 });
    assert.equal(body.data.overview.questionsPracticed, 0);
    assert.equal(body.data.overview.companiesTargeted, 0);
    assert.equal(body.data.overview.readiness, 0);
    assert.deepEqual(body.data.preparationAreas, []);
    assert.deepEqual(body.data.targetCompanies, []);
    assert.deepEqual(body.data.checklist, []);
    assert.deepEqual(body.data.checklistSummary, { completed: 0, total: 0 });
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/interview-arena: readiness/companiesTargeted are derived, not stored counters', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.stats[USER_ID] = { interviewsTakenCurrent: 8, interviewsTakenTarget: 20, problemsSolvedCurrent: 213 };
    store.prepAreas = [
      {
        id: 'a1', userId: USER_ID, name: 'DSA / Coding', icon: 'code2',
        progressCurrent: 60, progressTarget: 100,
        topics: [{ id: 't1', name: 'Arrays', status: 'Completed' }],
      },
      {
        id: 'a2', userId: USER_ID, name: 'System Design', icon: 'network',
        progressCurrent: 20, progressTarget: 100, topics: [],
      },
    ];
    store.companies = [
      { id: 'c1', userId: USER_ID, name: 'Google', status: 'Target' },
      { id: 'c2', userId: USER_ID, name: 'Amazon', status: 'Applied' },
    ];
    store.checklist = [
      { id: 'ch1', userId: USER_ID, task: 'Update resume', completed: true },
      { id: 'ch2', userId: USER_ID, task: 'Mock interview', completed: false },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.overview.mockInterviews, { current: 8, target: 20 });
    assert.equal(body.data.overview.questionsPracticed, 213);
    assert.equal(body.data.overview.companiesTargeted, 2);
    // (60 + 20) / (100 + 100) = 40%, proving it's computed from prep-area
    // progress rows rather than a stale/hardcoded counter.
    assert.equal(body.data.overview.readiness, 40);
    assert.equal(body.data.preparationAreas.length, 2);
    assert.deepEqual(body.data.checklistSummary, { completed: 1, total: 2 });
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/interview-arena: only this user\'s prep areas/companies/checklist are ever returned', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.prepAreas = [
      { id: 'a1', userId: USER_ID, name: 'DSA / Coding', icon: 'code2', progressCurrent: 50, progressTarget: 100, topics: [] },
      { id: 'a2', userId: 'someone-else', name: 'CS Core', icon: 'cpu', progressCurrent: 90, progressTarget: 100, topics: [] },
    ];
    store.companies = [
      { id: 'c1', userId: USER_ID, name: 'Google', status: 'Target' },
      { id: 'c2', userId: 'someone-else', name: 'Meta', status: 'Target' },
    ];
    store.checklist = [
      { id: 'ch1', userId: USER_ID, task: 'Mine', completed: false },
      { id: 'ch2', userId: 'someone-else', task: 'Not mine', completed: false },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.preparationAreas.length, 1);
    assert.equal(body.data.preparationAreas[0].name, 'DSA / Coding');
    assert.equal(body.data.targetCompanies.length, 1);
    assert.equal(body.data.targetCompanies[0].name, 'Google');
    assert.equal(body.data.checklist.length, 1);
    assert.equal(body.data.checklist[0].task, 'Mine');
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/interview-arena requires authentication', async () => {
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

test('PATCH /api/v1/interview-arena/checklist/:id flips completion and cannot act on another user\'s item', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.checklist = [{ id: '11111111-1111-1111-1111-111111111111', userId: USER_ID, task: 'Mock interview', completed: false }];

    const response = await fetch(`${baseUrl}/checklist/11111111-1111-1111-1111-111111111111`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.completed, true);

    // A different user's token must not be able to update this item.
    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/checklist/11111111-1111-1111-1111-111111111111`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: false }),
    });
    const forbiddenBody = await forbidden.json();
    assert.equal(forbidden.status, 404); // not found *for that user*, never leaks existence
    assert.equal(forbiddenBody.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/interview-arena/checklist/:id rejects an invalid body', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.checklist = [{ id: '11111111-1111-1111-1111-111111111111', userId: USER_ID, task: 'Mock interview', completed: false }];

    const response = await fetch(`${baseUrl}/checklist/11111111-1111-1111-1111-111111111111`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: 'yes' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('Interview Arena prep updates, company CRUD, and ownership isolation', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const areaId = '11111111-1111-1111-1111-111111111111';
    const topicId = '22222222-2222-2222-2222-222222222222';
    const companyId = '44444444-4444-4444-4444-444444444444';
    store.prepAreas = [
      { id: areaId, userId: USER_ID, name: 'Behavioral', icon: 'messages-square', progressCurrent: 10, progressTarget: 100, topics: [{ id: topicId, name: 'STAR stories', status: 'Planned' }] },
      { id: '55555555-5555-5555-5555-555555555555', userId: 'someone-else', name: 'System Design', icon: 'network', progressCurrent: 90, progressTarget: 100, topics: [] },
    ];
    store.companies = [{ id: companyId, userId: USER_ID, name: 'Google', status: 'Target' }];

    let response = await fetch(`${baseUrl}/prep-topics/${topicId}/status`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Learning' }),
    });
    let body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Learning');

    response = await fetch(`${baseUrl}/prep-areas/${areaId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 35 }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.progress.current, 35);

    response = await fetch(`${baseUrl}/companies`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Microsoft', status: 'Applied' }),
    });
    assert.equal(response.status, 201);

    response = await fetch(`${baseUrl}/companies/${companyId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Interviewing' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Interviewing');

    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    response = await fetch(`${baseUrl}/companies/${companyId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Rejected' }),
    });
    assert.equal(response.status, 404);

    response = await fetch(`${baseUrl}/companies/${companyId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
  } finally {
    restore();
    await close();
  }
});
