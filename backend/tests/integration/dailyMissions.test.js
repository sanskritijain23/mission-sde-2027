import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { dailyMissionsRepository } from '../../src/repositories/dailyMissions.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for the daily-missions endpoints — exercises the
 * full pipeline (HTTP -> auth -> validation -> controller -> service ->
 * mapper -> response envelope) without requiring a live database.
 *
 * dailyMissionsRepository is a plain exported singleton object, so its
 * methods are swapped for in-memory fakes directly (same technique used
 * in tests/integration/dashboard.test.js) — no module-mocking flag
 * needed. A real Postgres-backed rewrite of this suite is the natural
 * next step once a test database exists.
 */

const CREATED_AT = new Date('2026-07-25T09:00:00.000Z');
const USER_ID = 'user-1';

function testUuid(nextId) {
  return `00000000-0000-4000-8000-${String(nextId).padStart(12, '0')}`;
}

function makeInMemoryStore() {
  let nextId = 1;
  const rows = new Map();

  return {
    rows,
    async findForDate(userId, missionDate) {
      return [...rows.values()].filter(
        (r) => r.userId === userId && r.missionDate.getTime() === missionDate.getTime()
      );
    },
    async findByIdForUser(userId, id) {
      const row = rows.get(id);
      return row && row.userId === userId ? row : null;
    },
    async createMany(tasks) {
      for (const task of tasks) {
        const id = testUuid(nextId++);
        rows.set(id, { id, createdAt: CREATED_AT, ...task });
      }
    },
    async create(data) {
      const id = testUuid(nextId++);
      const row = { id, createdAt: CREATED_AT, ...data };
      rows.set(id, row);
      return row;
    },
    async updateForUser(userId, id, data) {
      const row = rows.get(id);
      if (!row || row.userId !== userId) return null;
      const updated = { ...row, ...data };
      rows.set(id, updated);
      return updated;
    },
    async deleteForUser(userId, id) {
      const row = rows.get(id);
      if (!row || row.userId !== userId) return false;
      rows.delete(id);
      return true;
    },
    async findAllCategories() {
      return [
        { id: 'dsa', label: 'DSA', description: 'DSA', iconKey: 'code2', color: 'emerald', suggestions: ['Solve 2 problems'] },
        { id: 'career', label: 'Career', description: 'Career', iconKey: 'briefcase', color: 'rose', suggestions: ['Improve resume'] },
      ];
    },
  };
}

function stubRepository() {
  const originals = { ...dailyMissionsRepository };
  const store = makeInMemoryStore();
  Object.assign(dailyMissionsRepository, {
    findForDate: store.findForDate,
    findByIdForUser: store.findByIdForUser,
    createMany: store.createMany,
    create: store.create,
    updateForUser: store.updateForUser,
    deleteForUser: store.deleteForUser,
    findAllCategories: store.findAllCategories,
  });
  return { restore: () => Object.assign(dailyMissionsRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/daily-missions`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/daily-missions auto-generates default tasks on first request for a fresh day', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.tasks.length, 2); // one suggestion per seeded category
    assert.equal(body.data.tasks[0].category, 'dsa');
    assert.equal(body.data.tasks[0].priority, 'high');
    assert.equal(body.data.tasks[0].xp, 50);
    assert.equal(body.data.tasks[0].isDefault, true);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/daily-missions creates a user task with normalized defaults (no xp/priority)', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'My custom task', category: 'career' }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.data.title, 'My custom task');
    assert.equal(body.data.isDefault, false);
    assert.equal(body.data.xp, 0);
    assert.equal(body.data.priority, null);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/daily-missions rejects an invalid category (Zod validation)', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'x', category: 'not-a-real-category' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/daily-missions/:id/toggle flips completion and cannot act on another user\'s task', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const created = await store.create({
      userId: USER_ID, title: 'Toggle me', category: 'dsa', completed: false,
      isDefault: false, priority: null, estimatedMinutes: null, xp: 0,
      progressCurrent: 0, progressTarget: 100, missionDate: new Date(),
    });

    const toggled = await fetch(`${baseUrl}/${created.id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    const toggledBody = await toggled.json();
    assert.equal(toggled.status, 200);
    assert.equal(toggledBody.data.completed, true);

    // A different user's token must not be able to toggle this task.
    const otherUserToken = signAccessToken({ sub: 'someone-else', email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/${created.id}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherUserToken}` },
    });
    const forbiddenBody = await forbidden.json();
    assert.equal(forbidden.status, 404); // not found *for that user*, never leaks existence
    assert.equal(forbiddenBody.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/daily-missions/:id removes the task', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const created = await store.create({
      userId: USER_ID, title: 'Delete me', category: 'dsa', completed: false,
      isDefault: false, priority: null, estimatedMinutes: null, xp: 0,
      progressCurrent: 0, progressTarget: 100, missionDate: new Date(),
    });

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

test('GET /api/v1/daily-missions/categories returns the global category config', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/categories`, { headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.categories.length, 2);
    assert.equal(body.data.categories[0].id, 'dsa');
    assert.deepEqual(body.data.categories[0].suggestions, ['Solve 2 problems']);
  } finally {
    restore();
    await close();
  }
});
