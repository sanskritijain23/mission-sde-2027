import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcrypt';

import { createApp } from '../../src/app.js';
import { authRepository } from '../../src/repositories/auth.repository.js';

/**
 * Real integration tests for the auth endpoints — exercises the full
 * pipeline (HTTP -> validation -> controller -> service -> repository ->
 * mapper -> response envelope) without requiring a live database.
 * authRepository is a plain exported singleton object, so its methods
 * are swapped for an in-memory fake directly (same technique used in
 * tests/integration/dailyMissions.test.js). bcrypt password hashing and
 * real JWT signing/verification are NOT stubbed — this exercises the
 * genuine security logic, not a fake.
 */

function makeInMemoryStore() {
  let nextId = 1;
  const usersByEmail = new Map(); // email -> user row
  const usersById = new Map(); // id -> user row
  const refreshTokens = new Map(); // tokenHash -> row
  const bootstrap = {
    userStats: [],
    progressAreas: [],
    dsaOverviews: [],
    dsaTopics: [],
    dsaTargets: [],
    csCoreSubjects: [],
    csCoreTopics: [],
    devRoadmapItems: [],
    interviewPrepAreas: [],
    interviewPrepTopics: [],
    interviewChecklistItems: [],
    resumeProfiles: [],
    resumeScores: [],
    resumeSections: [],
    dsaProblems: [],
    projects: [],
    achievements: [],
    deadlines: [],
    weeklyActivity: [],
    contributionEntries: [],
    journalEntries: [],
  };
  let bootstrapFailureModel = null;

  function makeUser({ email, passwordHash, name }) {
    const now = new Date();
    const user = {
      id: `user-${nextId++}`,
      email,
      passwordHash,
      name,
      avatarUrl: null,
      title: null,
      targetRole: null,
      targetCompany: null,
      joinedDate: now,
      level: 1,
      xp: 0,
      xpToNextLevel: 1000,
      streakCurrent: 0,
      streakLongest: 0,
      overallProgress: 0,
      createdAt: now,
      updatedAt: now,
    };
    usersByEmail.set(email, user);
    usersById.set(user.id, user);
    return user;
  }

  function makeRow(data) {
    return { id: `row-${nextId++}`, ...data };
  }

  function maybeFail(model) {
    if (bootstrapFailureModel === model) {
      throw new Error(`forced ${model} bootstrap failure`);
    }
  }

  function makeTx() {
    return {
      userStats: {
        create: async ({ data }) => {
          maybeFail('userStats');
          const row = makeRow(data);
          bootstrap.userStats.push(row);
          return row;
        },
      },
      progressArea: {
        createMany: async ({ data }) => {
          maybeFail('progressArea');
          bootstrap.progressAreas.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
      dsaOverview: {
        create: async ({ data }) => {
          maybeFail('dsaOverview');
          const row = makeRow(data);
          bootstrap.dsaOverviews.push(row);
          return row;
        },
      },
      dsaTopic: {
        createMany: async ({ data }) => {
          maybeFail('dsaTopic');
          bootstrap.dsaTopics.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
      dsaTarget: {
        createMany: async ({ data }) => {
          maybeFail('dsaTarget');
          bootstrap.dsaTargets.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
      csCoreSubject: {
        create: async ({ data }) => {
          maybeFail('csCoreSubject');
          const { topics, ...subjectData } = data;
          const subject = makeRow(subjectData);
          bootstrap.csCoreSubjects.push(subject);
          const topicRows = (topics?.create ?? []).map((topic) => makeRow({ ...topic, subjectId: subject.id }));
          bootstrap.csCoreTopics.push(...topicRows);
          return { ...subject, topics: topicRows };
        },
      },
      devRoadmapItem: {
        createMany: async ({ data }) => {
          maybeFail('devRoadmapItem');
          bootstrap.devRoadmapItems.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
      interviewPrepArea: {
        create: async ({ data }) => {
          maybeFail('interviewPrepArea');
          const { topics, ...areaData } = data;
          const area = makeRow(areaData);
          bootstrap.interviewPrepAreas.push(area);
          const topicRows = (topics?.create ?? []).map((topic) => makeRow({ ...topic, areaId: area.id }));
          bootstrap.interviewPrepTopics.push(...topicRows);
          return { ...area, topics: topicRows };
        },
      },
      interviewChecklistItem: {
        createMany: async ({ data }) => {
          maybeFail('interviewChecklistItem');
          bootstrap.interviewChecklistItems.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
      resumeProfile: {
        create: async ({ data }) => {
          maybeFail('resumeProfile');
          const row = makeRow(data);
          bootstrap.resumeProfiles.push(row);
          return row;
        },
      },
      resumeScore: {
        create: async ({ data }) => {
          maybeFail('resumeScore');
          const row = makeRow(data);
          bootstrap.resumeScores.push(row);
          return row;
        },
      },
      resumeSection: {
        createMany: async ({ data }) => {
          maybeFail('resumeSection');
          bootstrap.resumeSections.push(...data.map(makeRow));
          return { count: data.length };
        },
      },
    };
  }

  function snapshot() {
    return Object.fromEntries(Object.entries(bootstrap).map(([key, rows]) => [key, rows.length]));
  }

  function rollbackTo(lengths) {
    for (const [key, length] of Object.entries(lengths)) {
      bootstrap[key].splice(length);
    }
  }

  return {
    usersByEmail,
    usersById,
    refreshTokens,
    bootstrap,
    seedUser: makeUser,
    failBootstrapAt(model) {
      bootstrapFailureModel = model;
    },
    async findUserByEmail(email) {
      return usersByEmail.get(email) ?? null;
    },
    async findUserById(id) {
      return usersById.get(id) ?? null;
    },
    async createUser(data) {
      return makeUser(data);
    },
    async createUserWithBootstrap(data, bootstrapUser) {
      const lengths = snapshot();
      const user = makeUser(data);
      try {
        await bootstrapUser(makeTx(), user);
        return user;
      } catch (err) {
        usersByEmail.delete(user.email);
        usersById.delete(user.id);
        rollbackTo(lengths);
        throw err;
      }
    },
    async storeRefreshToken({ userId, tokenHash, expiresAt }) {
      const row = { id: `rt-${nextId++}`, userId, tokenHash, expiresAt, revokedAt: null, createdAt: new Date() };
      refreshTokens.set(tokenHash, row);
      return row;
    },
    async findRefreshTokenByHash(tokenHash) {
      return refreshTokens.get(tokenHash) ?? null;
    },
    async revokeRefreshToken(tokenHash) {
      const row = refreshTokens.get(tokenHash);
      if (!row || row.revokedAt) return false;
      row.revokedAt = new Date();
      return true;
    },
  };
}

function stubRepository() {
  const originals = { ...authRepository };
  const store = makeInMemoryStore();
  Object.assign(authRepository, {
    findUserByEmail: store.findUserByEmail,
    findUserById: store.findUserById,
    createUser: store.createUser,
    createUserWithBootstrap: store.createUserWithBootstrap,
    storeRefreshToken: store.storeRefreshToken,
    findRefreshTokenByHash: store.findRefreshTokenByHash,
    revokeRefreshToken: store.revokeRefreshToken,
  });
  return { restore: () => Object.assign(authRepository, originals), store };
}

/** Extracts the refreshToken cookie value from a Set-Cookie response header. */
function extractRefreshTokenCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return null;
  const match = setCookie.match(/refreshToken=([^;]+)/);
  return match ? match[1] : null;
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/auth`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('POST /api/v1/auth/register creates a user, bootstraps beginner structure, and returns accessToken + safe user shape', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'New.User@Example.com', password: 'correct-horse-battery', name: 'New User' }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.ok(body.data.accessToken);
    assert.equal(body.data.user.email, 'new.user@example.com'); // normalized
    assert.equal('passwordHash' in body.data.user, false);
    assert.ok(extractRefreshTokenCookie(response));

    const userId = body.data.user.id;
    const { bootstrap } = store;

    assert.equal(store.usersById.has(userId), true);
    assert.equal(bootstrap.userStats.length, 1);
    assert.equal(bootstrap.userStats[0].userId, userId);
    assert.equal(bootstrap.userStats[0].problemsSolvedCurrent, 0);
    assert.equal(bootstrap.userStats[0].projectsBuiltCurrent, 0);
    assert.equal(bootstrap.userStats[0].interviewsTakenCurrent, 0);

    assert.deepEqual(
      bootstrap.progressAreas.map((row) => [row.key, row.progressCurrent]),
      [
        ['dsa', 0],
        ['development', 0],
        ['cs-core', 0],
        ['projects', 0],
        ['career', 0],
      ]
    );

    assert.equal(bootstrap.dsaOverviews.length, 1);
    assert.equal(bootstrap.dsaOverviews[0].userId, userId);
    assert.equal(bootstrap.dsaOverviews[0].streakCurrent, 0);
    assert.ok(bootstrap.dsaTopics.length > 0);
    assert.ok(bootstrap.dsaTopics.every((row) => row.userId === userId));
    assert.ok(bootstrap.dsaTopics.every((row) => row.progressCurrent === 0));
    assert.ok(bootstrap.dsaTargets.length > 0);
    assert.ok(bootstrap.dsaTargets.every((row) => row.progressCurrent === 0));

    assert.ok(bootstrap.csCoreSubjects.length > 0);
    assert.ok(bootstrap.csCoreSubjects.every((row) => row.userId === userId));
    assert.ok(bootstrap.csCoreSubjects.every((row) => row.progressCurrent === 0));
    assert.ok(bootstrap.csCoreTopics.length > 0);
    assert.ok(bootstrap.csCoreTopics.every((row) => row.status === 'Planned'));

    assert.ok(bootstrap.devRoadmapItems.length > 0);
    assert.ok(bootstrap.devRoadmapItems.every((row) => row.userId === userId));
    assert.ok(bootstrap.devRoadmapItems.every((row) => row.progressCurrent === 0));
    assert.ok(bootstrap.devRoadmapItems.every((row) => row.status === 'Planned'));

    assert.ok(bootstrap.interviewPrepAreas.length > 0);
    assert.ok(bootstrap.interviewPrepAreas.every((row) => row.userId === userId));
    assert.ok(bootstrap.interviewPrepAreas.every((row) => row.progressCurrent === 0));
    assert.ok(bootstrap.interviewPrepTopics.length > 0);
    assert.ok(bootstrap.interviewPrepTopics.every((row) => row.status === 'Planned'));
    assert.ok(bootstrap.interviewChecklistItems.length > 0);
    assert.ok(bootstrap.interviewChecklistItems.every((row) => row.userId === userId));
    assert.ok(bootstrap.interviewChecklistItems.every((row) => row.completed === false));

    assert.equal(bootstrap.resumeProfiles.length, 1);
    assert.equal(bootstrap.resumeProfiles[0].userId, userId);
    assert.equal(bootstrap.resumeProfiles[0].fullName, 'New User');
    assert.equal(bootstrap.resumeProfiles[0].email, 'new.user@example.com');
    assert.equal(bootstrap.resumeScores.length, 1);
    assert.deepEqual(
      {
        overall: bootstrap.resumeScores[0].overall,
        ats: bootstrap.resumeScores[0].ats,
        impact: bootstrap.resumeScores[0].impact,
        completeness: bootstrap.resumeScores[0].completeness,
      },
      { overall: 0, ats: 0, impact: 0, completeness: 0 }
    );
    assert.ok(bootstrap.resumeSections.length > 0);
    assert.ok(bootstrap.resumeSections.every((row) => row.status === 'Pending' && row.score === 0));

    assert.equal(bootstrap.projects.length, 0);
    assert.equal(bootstrap.dsaProblems.length, 0);
    assert.equal(bootstrap.achievements.length, 0);
    assert.equal(bootstrap.deadlines.length, 0);
    assert.equal(bootstrap.weeklyActivity.length, 0);
    assert.equal(bootstrap.contributionEntries.length, 0);
    assert.equal(bootstrap.journalEntries.length, 0);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/register rolls back the user if bootstrap fails', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    store.failBootstrapAt('csCoreSubject');

    const response = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rollback@example.com', password: 'password1234', name: 'Rollback User' }),
    });
    const body = await response.json();

    assert.equal(response.status, 500);
    assert.equal(body.error.code, 'INTERNAL_ERROR');
    assert.equal(store.usersByEmail.has('rollback@example.com'), false);
    assert.equal(store.usersById.size, 0);
    assert.equal(store.bootstrap.userStats.length, 0);
    assert.equal(store.bootstrap.progressAreas.length, 0);
    assert.equal(store.bootstrap.dsaTopics.length, 0);
    assert.equal(store.refreshTokens.size, 0);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/register rejects a duplicate email', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    store.seedUser({ email: 'dup@example.com', passwordHash: await bcrypt.hash('whatever123', 4), name: 'Existing' });

    const response = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dup@example.com', password: 'another-password', name: 'Duplicate' }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/login succeeds with the correct password', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    store.seedUser({ email: 'login@example.com', passwordHash: await bcrypt.hash('correct-password', 4), name: 'Login User' });

    const response = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'login@example.com', password: 'correct-password' }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.ok(body.data.accessToken);
    assert.equal(body.data.user.email, 'login@example.com');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/login: unknown email and wrong password return an identical, neutral error', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    store.seedUser({ email: 'known@example.com', passwordHash: await bcrypt.hash('right-password', 4), name: 'Known User' });

    const unknownEmailResponse = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'anything' }),
    });
    const unknownEmailBody = await unknownEmailResponse.json();

    const wrongPasswordResponse = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'known@example.com', password: 'wrong-password' }),
    });
    const wrongPasswordBody = await wrongPasswordResponse.json();

    assert.equal(unknownEmailResponse.status, 401);
    assert.equal(wrongPasswordResponse.status, 401);
    assert.equal(unknownEmailBody.error.code, wrongPasswordBody.error.code);
    assert.equal(unknownEmailBody.error.message, wrongPasswordBody.error.message);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/refresh rotates the token: old token stops working, new one works', async () => {
  const { restore } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const registerResponse = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rotate@example.com', password: 'password1234', name: 'Rotate User' }),
    });
    const originalRefreshToken = extractRefreshTokenCookie(registerResponse);
    assert.ok(originalRefreshToken);

    const refreshResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { Cookie: `refreshToken=${originalRefreshToken}` },
    });
    const refreshBody = await refreshResponse.json();
    const newRefreshToken = extractRefreshTokenCookie(refreshResponse);

    assert.equal(refreshResponse.status, 200);
    assert.ok(refreshBody.data.accessToken);
    assert.ok(newRefreshToken);
    assert.notEqual(newRefreshToken, originalRefreshToken);

    // Reusing the original (now-rotated-out) refresh token must fail.
    const reuseResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { Cookie: `refreshToken=${originalRefreshToken}` },
    });
    const reuseBody = await reuseResponse.json();
    assert.equal(reuseResponse.status, 401);
    assert.equal(reuseBody.error.code, 'UNAUTHORIZED');

    // The new refresh token, however, must still work.
    const secondRefreshResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { Cookie: `refreshToken=${newRefreshToken}` },
    });
    assert.equal(secondRefreshResponse.status, 200);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/refresh rejects a missing or garbage refresh token', async () => {
  const { restore } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/refresh`, { method: 'POST' });
    assert.equal(response.status, 401);

    const garbageResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { Cookie: 'refreshToken=not-a-real-token' },
    });
    assert.equal(garbageResponse.status, 401);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/auth/logout revokes the refresh token, and a subsequent refresh fails', async () => {
  const { restore } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const registerResponse = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'logout@example.com', password: 'password1234', name: 'Logout User' }),
    });
    const refreshToken = extractRefreshTokenCookie(registerResponse);
    const registerBody = await registerResponse.json();
    const accessToken = registerBody.data.accessToken;

    const logoutResponse = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, Cookie: `refreshToken=${refreshToken}` },
    });
    assert.equal(logoutResponse.status, 200);

    const refreshAfterLogout = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { Cookie: `refreshToken=${refreshToken}` },
    });
    assert.equal(refreshAfterLogout.status, 401);
  } finally {
    restore();
    await close();
  }
});
