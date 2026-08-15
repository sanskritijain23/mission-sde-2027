import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { csCoreRepository } from '../../src/repositories/csCore.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for GET /api/v1/cs-core — exercises the full
 * pipeline (HTTP -> auth -> controller -> service -> repository ->
 * mapper -> response envelope) without requiring a live database.
 * csCoreRepository is a plain exported singleton object, so its methods
 * are swapped for an in-memory fake directly (same technique used in
 * tests/integration/dsaJourney.test.js).
 */

const USER_ID = 'user-1';

function makeInMemoryStore() {
  return {
    subjects: [],
    goals: [],
    async findSubjectsByUserId(userId) {
      return this.subjects.filter((s) => s.userId === userId);
    },
    async findGoalsByUserId(userId) {
      return this.goals.filter((g) => g.userId === userId);
    },
    async updateTopicStatusForUser(userId, id, status) {
      for (const subject of this.subjects) {
        if (subject.userId !== userId) continue;
        const topic = subject.topics.find((t) => t.id === id);
        if (topic) {
          topic.status = status;
          return topic;
        }
      }
      return null;
    },
    async updateSubjectForUser(userId, id, data) {
      const subject = this.subjects.find((s) => s.id === id && s.userId === userId);
      if (!subject) return null;
      Object.assign(subject, data);
      return subject;
    },
    async createGoal(userId, data) {
      const row = { id: '33333333-3333-3333-3333-333333333333', userId, ...data };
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
  const originals = { ...csCoreRepository };
  const store = makeInMemoryStore();
  Object.assign(csCoreRepository, {
    findSubjectsByUserId: store.findSubjectsByUserId.bind(store),
    findGoalsByUserId: store.findGoalsByUserId.bind(store),
    updateTopicStatusForUser: store.updateTopicStatusForUser.bind(store),
    updateSubjectForUser: store.updateSubjectForUser.bind(store),
    createGoal: store.createGoal.bind(store),
    updateGoalForUser: store.updateGoalForUser.bind(store),
    deleteGoalForUser: store.deleteGoalForUser.bind(store),
  });
  return { restore: () => Object.assign(csCoreRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/cs-core`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/cs-core returns a well-formed empty view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.overallProgress, 0);
    assert.equal(body.data.totalSubjects, 0);
    assert.equal(body.data.completedTopics, 0);
    assert.equal(body.data.totalTopics, 0);
    assert.deepEqual(body.data.subjects, []);
    assert.deepEqual(body.data.goals, []);
    assert.equal(body.data.currentFocus, null);
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/cs-core: overallProgress is derived from topic completion, not a stored counter', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.subjects = [
      {
        id: 's1', userId: USER_ID, name: 'Operating Systems', icon: 'cpu',
        progressCurrent: 38, progressTarget: 100,
        topics: [
          { id: 't1', name: 'Process Management', status: 'Completed' },
          { id: 't2', name: 'Process Scheduling', status: 'Learning' },
          { id: 't3', name: 'Virtual Memory', status: 'Planned' },
          { id: 't4', name: 'File Systems', status: 'Planned' },
        ],
      },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    // 1 of 4 topics completed = 25%, proving it's computed from topic
    // rows rather than trusting a hardcoded/stale counter.
    assert.equal(body.data.completedTopics, 1);
    assert.equal(body.data.totalTopics, 4);
    assert.equal(body.data.overallProgress, 25);
    assert.equal(body.data.subjects[0].status, 'Learning');
    assert.deepEqual(body.data.currentFocus, {
      subjectId: 's1',
      subjectName: 'Operating Systems',
      topicId: 't2',
      topicName: 'Process Scheduling',
    });
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/cs-core: only this user\'s subjects/goals are ever returned', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.subjects = [
      { id: 's1', userId: USER_ID, name: 'DBMS', icon: 'database', progressCurrent: 50, progressTarget: 100, topics: [] },
      { id: 's2', userId: 'someone-else', name: 'Networks', icon: 'network', progressCurrent: 90, progressTarget: 100, topics: [] },
    ];
    store.goals = [
      { id: 'g1', userId: USER_ID, text: 'Finish DBMS indexing' },
      { id: 'g2', userId: 'someone-else', text: 'Not mine' },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.subjects.length, 1);
    assert.equal(body.data.subjects[0].name, 'DBMS');
    assert.equal(body.data.goals.length, 1);
    assert.equal(body.data.goals[0].text, 'Finish DBMS indexing');
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/cs-core requires authentication', async () => {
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

test('CS Core topic status, subject progress, goal CRUD, and ownership isolation', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const subjectId = '11111111-1111-1111-1111-111111111111';
    const topicId = '22222222-2222-2222-2222-222222222222';
    const goalId = '44444444-4444-4444-4444-444444444444';
    store.subjects = [
      { id: subjectId, userId: USER_ID, name: 'DBMS', icon: 'database', progressCurrent: 20, progressTarget: 100, topics: [{ id: topicId, name: 'Indexing', status: 'Planned' }] },
      { id: '55555555-5555-5555-5555-555555555555', userId: 'someone-else', name: 'OS', icon: 'cpu', progressCurrent: 80, progressTarget: 100, topics: [{ id: '66666666-6666-6666-6666-666666666666', name: 'Threads', status: 'Planned' }] },
    ];
    store.goals = [{ id: goalId, userId: USER_ID, text: 'Finish indexing' }];

    let response = await fetch(`${baseUrl}/topics/${topicId}/status`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' }),
    });
    let body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Completed');

    response = await fetch(`${baseUrl}/subjects/${subjectId}/progress`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 45 }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.progress.current, 45);

    response = await fetch(`${baseUrl}/goals`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Revise transactions' }),
    });
    assert.equal(response.status, 201);

    response = await fetch(`${baseUrl}/goals/${goalId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Finish normalization' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.text, 'Finish normalization');

    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    response = await fetch(`${baseUrl}/goals/${goalId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Not allowed' }),
    });
    assert.equal(response.status, 404);

    response = await fetch(`${baseUrl}/goals/${goalId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
  } finally {
    restore();
    await close();
  }
});
