import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcrypt';

import { createApp } from '../../src/app.js';
import { userRepository } from '../../src/repositories/user.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for the User domain — exercises the full
 * pipeline (HTTP -> requireAuth -> validation -> controller -> service ->
 * repository -> mapper -> response envelope) without a live database.
 * `userRepository` is a plain exported singleton, so its methods are
 * swapped for an in-memory fake directly (same technique used in
 * tests/integration/auth.test.js). Real bcrypt hashing and real JWT
 * signing/verification are NOT stubbed.
 */

const PASSWORD = 'correct-horse-battery';

function makeInMemoryStore() {
  let nextId = 1;
  const usersById = new Map();
  const refreshTokens = new Map(); // tokenHash -> row, keyed by userId for the assertions below

  function makeUser(overrides = {}) {
    const now = new Date();
    const user = {
      id: `user-${nextId++}`,
      email: 'demo@missionsde.dev',
      passwordHash: null, // set by seedUser
      name: 'Sanskriti Sharma',
      avatarUrl: null,
      title: 'Software Engineer',
      targetRole: 'SDE-2',
      targetCompany: 'Acme',
      joinedDate: now,
      level: 4,
      xp: 3200,
      xpToNextLevel: 4000,
      streakCurrent: 12,
      streakLongest: 30,
      overallProgress: 62,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
    usersById.set(user.id, user);
    return user;
  }

  return {
    usersById,
    refreshTokens,
    async seedUser(overrides = {}) {
      const passwordHash = await bcrypt.hash(overrides.password ?? PASSWORD, 4);
      const { password, ...rest } = overrides;
      return makeUser({ ...rest, passwordHash });
    },
    seedRefreshToken(userId) {
      const hash = `hash-${userId}-${refreshTokens.size}`;
      refreshTokens.set(hash, { userId, revokedAt: null });
      return hash;
    },
    async findById(id) {
      return usersById.get(id) ?? null;
    },
    async findByEmail(email) {
      return [...usersById.values()].find((u) => u.email === email) ?? null;
    },
    async updateProfile(id, data) {
      const user = usersById.get(id);
      if (!user) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }
      const existing = [...usersById.values()].find(
        (u) => data.email && u.email === data.email && u.id !== id
      );
      if (existing) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      Object.assign(user, data, { updatedAt: new Date() });
      return user;
    },
    async updatePasswordAndRevokeTokens(id, passwordHash) {
      const user = usersById.get(id);
      user.passwordHash = passwordHash;
      user.updatedAt = new Date();
      for (const row of refreshTokens.values()) {
        if (row.userId === id && !row.revokedAt) row.revokedAt = new Date();
      }
      return user;
    },
    async deleteUser(id) {
      if (!usersById.has(id)) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }
      usersById.delete(id);
      for (const [hash, row] of refreshTokens) {
        if (row.userId === id) refreshTokens.delete(hash);
      }
    },
  };
}

function stubRepository() {
  const originals = { ...userRepository };
  const store = makeInMemoryStore();
  Object.assign(userRepository, {
    findById: store.findById,
    findByEmail: store.findByEmail,
    updateProfile: store.updateProfile,
    updatePasswordAndRevokeTokens: store.updatePasswordAndRevokeTokens,
    deleteUser: store.deleteUser,
  });
  return { restore: () => Object.assign(userRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://localhost:${port}/api/v1/user`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function authHeader(user) {
  const token = signAccessToken({ sub: user.id, email: user.email });
  return { Authorization: `Bearer ${token}` };
}

test('GET /api/v1/user/me returns the authenticated user, without passwordHash', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const response = await fetch(`${baseUrl}/me`, { headers: authHeader(user) });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.id, user.id);
    assert.equal(body.data.email, user.email);
    assert.equal('passwordHash' in body.data, false);
  } finally {
    restore();
    await close();
  }
});

test('GET /api/v1/user/me without a token is rejected', async () => {
  const { restore } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/me`);
    assert.equal(response.status, 401);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me updates allowed profile fields', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const response = await fetch(`${baseUrl}/me`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'New Name', targetRole: 'SDE-3' }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.name, 'New Name');
    assert.equal(body.data.targetRole, 'SDE-3');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me normalizes email the same way as Auth', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const response = await fetch(`${baseUrl}/me`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'New.Email@Example.com' }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.email, 'new.email@example.com');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me rejects a duplicate email owned by another user', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    await store.seedUser({ email: 'taken@example.com' });
    const user = await store.seedUser({ email: 'me@example.com' });

    const response = await fetch(`${baseUrl}/me`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'taken@example.com' }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me rejects a whitespace-only name', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const response = await fetch(`${baseUrl}/me`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '   ' }),
    });

    assert.equal(response.status, 400);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me/password succeeds with the correct current password and revokes refresh tokens', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const tokenHash = store.seedRefreshToken(user.id);

    const response = await fetch(`${baseUrl}/me/password`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: PASSWORD, newPassword: 'new-strong-password' }),
    });

    assert.equal(response.status, 200);
    assert.ok(store.refreshTokens.get(tokenHash).revokedAt, 'refresh token should be revoked');

    const updatedUser = store.usersById.get(user.id);
    const stillMatchesOldPassword = await bcrypt.compare(PASSWORD, updatedUser.passwordHash);
    const matchesNewPassword = await bcrypt.compare('new-strong-password', updatedUser.passwordHash);
    assert.equal(stillMatchesOldPassword, false);
    assert.equal(matchesNewPassword, true);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/user/me/password rejects an incorrect current password', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser();
    const response = await fetch(`${baseUrl}/me/password`, {
      method: 'PATCH',
      headers: { ...authHeader(user), 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'wrong-password', newPassword: 'new-strong-password' }),
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, 'UNAUTHORIZED');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/user/me deletes only the authenticated user\'s account', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const user = await store.seedUser({ email: 'a@example.com' });
    const other = await store.seedUser({ email: 'b@example.com' });

    const response = await fetch(`${baseUrl}/me`, {
      method: 'DELETE',
      headers: authHeader(user),
    });

    assert.equal(response.status, 200);
    assert.equal(store.usersById.has(user.id), false);
    assert.equal(store.usersById.has(other.id), true);
  } finally {
    restore();
    await close();
  }
});

test('user endpoints never let one user act on another user\'s account (ownership isolation)', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, close } = await startServer();
  try {
    const userA = await store.seedUser({ email: 'a2@example.com' });
    const userB = await store.seedUser({ email: 'b2@example.com' });

    // userB's token only ever resolves req.user.id to userB — there is no
    // route parameter carrying a target id, so userA's data is never
    // reachable from userB's token by construction.
    const response = await fetch(`${baseUrl}/me`, { headers: authHeader(userB) });
    const body = await response.json();

    assert.equal(body.data.id, userB.id);
    assert.notEqual(body.data.id, userA.id);
  } finally {
    restore();
    await close();
  }
});
