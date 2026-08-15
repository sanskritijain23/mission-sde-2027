import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { deadlinesRepository } from '../../src/repositories/deadlines.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for the deadlines endpoints — exercises the
 * full pipeline (HTTP -> auth -> validation -> controller -> service ->
 * mapper -> response envelope) without requiring a live database.
 *
 * deadlinesRepository is a plain exported singleton object, so its
 * methods are swapped for in-memory fakes directly (same technique used
 * in tests/integration/dailyMissions.test.js) — no module-mocking flag
 * needed.
 */

const USER_ID = 'user-1';

function testUuid(nextId) {
  return `00000000-0000-4000-8000-${String(nextId).padStart(12, '0')}`;
}

function makeInMemoryStore() {
  let nextId = 1;
  const rows = new Map();

  return {
    rows,
    async findByUserId(userId) {
      return [...rows.values()].filter((r) => r.userId === userId);
    },
    async findByIdForUser(userId, id) {
      const row = rows.get(id);
      return row && row.userId === userId ? row : null;
    },
    async create(data) {
      const id = testUuid(nextId++);
      const row = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
      rows.set(id, row);
      return row;
    },
    async updateForUser(userId, id, data) {
      const row = rows.get(id);
      if (!row || row.userId !== userId) return null;
      const updated = { ...row, ...data, updatedAt: new Date() };
      rows.set(id, updated);
      return updated;
    },
    async deleteForUser(userId, id) {
      const row = rows.get(id);
      if (!row || row.userId !== userId) return false;
      rows.delete(id);
      return true;
    },
  };
}

function stubRepository() {
  const originals = { ...deadlinesRepository };
  const store = makeInMemoryStore();
  Object.assign(deadlinesRepository, {
    findByUserId: store.findByUserId,
    findByIdForUser: store.findByIdForUser,
    create: store.create,
    updateForUser: store.updateForUser,
    deleteForUser: store.deleteForUser,
  });
  return { restore: () => Object.assign(deadlinesRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/deadlines`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/deadlines returns only the authenticated user\'s deadlines, soonest first', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    await store.create({ userId: USER_ID, title: 'Far out', date: new Date('2026-12-01'), category: 'DSA', type: 'goal', priority: 'medium', linkedGoalId: null });
    await store.create({ userId: USER_ID, title: 'Soonest', date: new Date('2026-08-14'), category: 'DSA', type: 'goal', priority: 'high', linkedGoalId: null });
    await store.create({ userId: 'someone-else', title: 'Not mine', date: new Date('2026-08-10'), category: 'DSA', type: 'goal', priority: 'high', linkedGoalId: null });

    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.deadlines.length, 2);
    assert.equal(body.data.deadlines[0].title, 'Soonest');
    assert.equal(body.data.deadlines[1].title, 'Far out');
    assert.equal(typeof body.data.deadlines[0].daysRemaining, 'number');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/deadlines creates a deadline for the authenticated user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Mock interview', date: '2026-09-01', category: 'Interview', type: 'goal', priority: 'high' }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.data.title, 'Mock interview');
    assert.equal(body.data.date, '2026-09-01');
    assert.equal(body.data.priority, 'high');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/deadlines rejects an invalid priority (Zod validation)', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'x', date: '2026-09-01', category: 'DSA', type: 'goal', priority: 'urgent' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/deadlines rejects a malformed date', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'x', date: '09/01/2026', category: 'DSA', type: 'goal', priority: 'high' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/deadlines/:id updates fields and cannot act on another user\'s deadline', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const created = await store.create({ userId: USER_ID, title: 'Original', date: new Date('2026-08-20'), category: 'DSA', type: 'goal', priority: 'medium', linkedGoalId: null });

    const updated = await fetch(`${baseUrl}/${created.id}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated title', priority: 'high' }),
    });
    const updatedBody = await updated.json();
    assert.equal(updated.status, 200);
    assert.equal(updatedBody.data.title, 'Updated title');
    assert.equal(updatedBody.data.priority, 'high');

    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/${created.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Hijacked' }),
    });
    const forbiddenBody = await forbidden.json();
    assert.equal(forbidden.status, 404); // not found *for that user*, never leaks existence
    assert.equal(forbiddenBody.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/deadlines/:id removes the deadline, scoped to the owner', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const created = await store.create({ userId: USER_ID, title: 'Delete me', date: new Date('2026-08-20'), category: 'DSA', type: 'goal', priority: 'low', linkedGoalId: null });

    const response = await fetch(`${baseUrl}/${created.id}`, { method: 'DELETE', headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.deleted, true);
    assert.equal(store.rows.has(created.id), false);
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/deadlines/:id returns 404 for a nonexistent id', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/00000000-0000-4000-8000-000000000000`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});
