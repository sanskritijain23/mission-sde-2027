import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { dsaJourneyRepository } from '../../src/repositories/dsaJourney.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for GET /api/v1/dsa-journey — exercises the
 * full pipeline (HTTP -> auth -> controller -> service -> repository ->
 * mapper -> response envelope) without requiring a live database.
 * dsaJourneyRepository is a plain exported singleton object, so its
 * methods are swapped for an in-memory fake directly (same technique
 * used in tests/integration/dailyMissions.test.js and projectLab.test.js).
 */

const USER_ID = 'user-1';

function makeInMemoryStore() {
  return {
    overview: null,
    topics: [],
    problems: [],
    targets: [],
    async findOverviewByUserId(userId) {
      return this.overview && this.overview.userId === userId ? this.overview : null;
    },
    async findTopicsByUserId(userId) {
      return this.topics.filter((t) => t.userId === userId);
    },
    async findTargetsByUserId(userId) {
      return this.targets.filter((t) => t.userId === userId);
    },
    async findRecentProblemsByUserId(userId, limit = 10) {
      return this.problems
        .filter((p) => p.userId === userId)
        .sort((a, b) => b.solvedDate - a.solvedDate)
        .slice(0, limit);
    },
    async countSolvedByUserId(userId) {
      return this.problems.filter((p) => p.userId === userId && p.status === 'Solved').length;
    },
    async countByDifficultyForUser(userId) {
      const solved = this.problems.filter((p) => p.userId === userId && p.status === 'Solved');
      const byDifficulty = new Map();
      for (const p of solved) {
        byDifficulty.set(p.difficulty, (byDifficulty.get(p.difficulty) ?? 0) + 1);
      }
      return [...byDifficulty.entries()].map(([difficulty, count]) => ({
        difficulty,
        _count: { _all: count },
      }));
    },
    async updateOverviewForUser(userId, data) {
      this.overview = { userId, currentGoalTarget: 0, problemsSolvedTarget: 0, streakCurrent: 0, ...this.overview, ...data };
      return this.overview;
    },
    async findTopicByIdForUser(userId, id) {
      return this.topics.find((t) => t.id === id && t.userId === userId) ?? null;
    },
    async updateTopicForUser(userId, id, data) {
      const topic = this.topics.find((t) => t.id === id && t.userId === userId);
      if (!topic) return null;
      Object.assign(topic, data);
      return topic;
    },
    async createProblem(userId, data) {
      const topic = this.topics.find((t) => t.id === data.topicId && t.userId === userId);
      const row = {
        id: '33333333-3333-3333-3333-333333333333',
        userId,
        solvedDate: data.solvedDate ?? new Date('2026-08-14'),
        ...data,
        topic: { name: topic.name },
      };
      this.problems.push(row);
      return row;
    },
    async updateProblemForUser(userId, id, data) {
      const problem = this.problems.find((p) => p.id === id && p.userId === userId);
      if (!problem) return null;
      Object.assign(problem, data);
      if (data.topicId) {
        const topic = this.topics.find((t) => t.id === data.topicId && t.userId === userId);
        problem.topic = { name: topic.name };
      }
      return problem;
    },
    async deleteProblemForUser(userId, id) {
      const before = this.problems.length;
      this.problems = this.problems.filter((p) => !(p.id === id && p.userId === userId));
      return this.problems.length < before;
    },
    async createTarget(userId, data) {
      const row = { id: '44444444-4444-4444-4444-444444444444', userId, ...data };
      this.targets.push(row);
      return row;
    },
    async updateTargetForUser(userId, id, data) {
      const target = this.targets.find((t) => t.id === id && t.userId === userId);
      if (!target) return null;
      Object.assign(target, data);
      return target;
    },
    async deleteTargetForUser(userId, id) {
      const before = this.targets.length;
      this.targets = this.targets.filter((t) => !(t.id === id && t.userId === userId));
      return this.targets.length < before;
    },
  };
}

function stubRepository() {
  const originals = { ...dsaJourneyRepository };
  const store = makeInMemoryStore();
  Object.assign(dsaJourneyRepository, {
    findOverviewByUserId: store.findOverviewByUserId.bind(store),
    findTopicsByUserId: store.findTopicsByUserId.bind(store),
    findTargetsByUserId: store.findTargetsByUserId.bind(store),
    findRecentProblemsByUserId: store.findRecentProblemsByUserId.bind(store),
    countSolvedByUserId: store.countSolvedByUserId.bind(store),
    countByDifficultyForUser: store.countByDifficultyForUser.bind(store),
    updateOverviewForUser: store.updateOverviewForUser.bind(store),
    findTopicByIdForUser: store.findTopicByIdForUser.bind(store),
    updateTopicForUser: store.updateTopicForUser.bind(store),
    createProblem: store.createProblem.bind(store),
    updateProblemForUser: store.updateProblemForUser.bind(store),
    deleteProblemForUser: store.deleteProblemForUser.bind(store),
    createTarget: store.createTarget.bind(store),
    updateTargetForUser: store.updateTargetForUser.bind(store),
    deleteTargetForUser: store.deleteTargetForUser.bind(store),
  });
  return { restore: () => Object.assign(dsaJourneyRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/dsa-journey`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/dsa-journey returns a well-formed empty view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.totalProblemsSolved, 0);
    assert.deepEqual(body.data.currentGoal, { current: 0, target: 0 });
    assert.deepEqual(body.data.ultimateGoal, { current: 0, target: 0 });
    assert.deepEqual(body.data.difficultyBreakdown, { easy: 0, medium: 0, hard: 0 });
    assert.deepEqual(body.data.topics, []);
    assert.deepEqual(body.data.recentProblems, []);
    assert.deepEqual(body.data.nextTargets, []);
    assert.deepEqual(body.data.streak, { current: 0 });
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/dsa-journey: totalProblemsSolved matches the count of solved problem rows, not a separately stored counter', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.overview = { userId: USER_ID, currentGoalTarget: 250, problemsSolvedTarget: 500, streakCurrent: 12 };
    store.problems = [
      { id: 'p1', userId: USER_ID, title: 'Two Sum', difficulty: 'Easy', status: 'Solved', topic: { name: 'Arrays' }, solvedDate: new Date('2026-08-01') },
      { id: 'p2', userId: USER_ID, title: 'Coin Change', difficulty: 'Medium', status: 'Solved', topic: { name: 'DP' }, solvedDate: new Date('2026-08-02') },
      { id: 'p3', userId: USER_ID, title: 'Course Schedule', difficulty: 'Hard', status: 'Revision', topic: { name: 'Graphs' }, solvedDate: new Date('2026-08-03') },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    // Only 2 of the 3 seeded problems are status 'Solved' — the count must
    // reflect that, proving it's derived from rows rather than trusting
    // a hardcoded/stale counter.
    assert.equal(body.data.totalProblemsSolved, 2);
    assert.deepEqual(body.data.currentGoal, { current: 2, target: 250 });
    assert.deepEqual(body.data.difficultyBreakdown, { easy: 1, medium: 1, hard: 0 });
    assert.equal(body.data.recentProblems.length, 3);
    assert.equal(body.data.recentProblems[0].title, 'Course Schedule'); // most recent first
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/dsa-journey: topic solvedCount is derived per-topic, and only this user\'s data is ever returned', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.topics = [
      { id: 't1', userId: USER_ID, name: 'Arrays', progressCurrent: 80, progressTarget: 100, levelLabel: 'Expert', focus: null, _count: { problems: 5 } },
      { id: 't2', userId: 'someone-else', name: 'Graphs', progressCurrent: 10, progressTarget: 100, levelLabel: 'Beginner', focus: null, _count: { problems: 99 } },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.topics.length, 1);
    assert.equal(body.data.topics[0].name, 'Arrays');
    assert.equal(body.data.topics[0].solvedCount, 5);
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/dsa-journey: nextTargets reflects the DsaTarget rows for this user', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    store.targets = [
      { id: 'g1', userId: USER_ID, title: 'Finish DP set', progressCurrent: 38, progressTarget: 100, priority: 'high' },
    ];

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(body.data.nextTargets.length, 1);
    assert.equal(body.data.nextTargets[0].title, 'Finish DP set');
    assert.equal(body.data.nextTargets[0].priority, 'high');
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/dsa-journey requires authentication', async () => {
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

test('DSA problem create/update/delete, topic update, target CRUD, and ownership isolation', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const topicId = '11111111-1111-1111-1111-111111111111';
    const problemId = '22222222-2222-2222-2222-222222222222';
    const targetId = '55555555-5555-5555-5555-555555555555';
    store.topics = [
      { id: topicId, userId: USER_ID, name: 'Arrays', progressCurrent: 20, progressTarget: 100, levelLabel: null, focus: null, _count: { problems: 0 } },
      { id: '66666666-6666-6666-6666-666666666666', userId: 'someone-else', name: 'Graphs', progressCurrent: 90, progressTarget: 100, levelLabel: null, focus: null, _count: { problems: 0 } },
    ];
    store.problems = [{ id: problemId, userId: USER_ID, title: 'Two Sum', difficulty: 'Easy', status: 'Solved', topicId, topic: { name: 'Arrays' }, solvedDate: new Date('2026-08-01') }];
    store.targets = [{ id: targetId, userId: USER_ID, title: 'Finish arrays', progressCurrent: 10, progressTarget: 100, priority: 'high' }];

    let response = await fetch(`${baseUrl}/problems`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '3Sum', difficulty: 'Medium', topicId }),
    });
    let body = await response.json();
    assert.equal(response.status, 201);
    assert.equal(body.data.title, '3Sum');

    response = await fetch(`${baseUrl}/problems/${problemId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Revision' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Revision');

    response = await fetch(`${baseUrl}/topics/${topicId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 55, levelLabel: 'Strong' }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.progress.current, 55);
    assert.equal(body.data.levelLabel, 'Strong');

    response = await fetch(`${baseUrl}/targets`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Finish DP', priority: 'medium' }),
    });
    assert.equal(response.status, 201);

    response = await fetch(`${baseUrl}/targets/${targetId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 40 }),
    });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.progress.current, 40);

    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    response = await fetch(`${baseUrl}/problems/${problemId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Solved' }),
    });
    assert.equal(response.status, 404);

    response = await fetch(`${baseUrl}/problems/${problemId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
    response = await fetch(`${baseUrl}/targets/${targetId}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(response.status, 200);
  } finally {
    restore();
    await close();
  }
});
