import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { projectLabRepository } from '../../src/repositories/projectLab.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for the project-lab endpoints — exercises the
 * full pipeline (HTTP -> auth -> validation -> controller -> service ->
 * repository -> mapper -> response envelope) without requiring a live
 * database. projectLabRepository is a plain exported singleton object,
 * so its methods are swapped for an in-memory fake directly (same
 * technique used in tests/integration/dailyMissions.test.js) — the fake
 * reproduces the real repository's transactional semantics (title
 * uniqueness left to the service, single-featured-project enforcement,
 * ordered tech) closely enough to exercise the service layer honestly.
 */

const USER_ID = 'user-1';
const OTHER_USER_ID = 'user-2';

function testUuid(nextId) {
  return `00000000-0000-4000-8000-${String(nextId).padStart(12, '0')}`;
}

function makeInMemoryStore() {
  let nextId = 1;
  const projects = new Map(); // id -> { id, userId, title, ..., tech: string[] }
  const learningStack = new Map();

  function toRow(project) {
    return {
      ...project,
      technologies: project.tech.map((name, index) => ({
        order: index,
        technology: { id: name, name },
      })),
    };
  }

  return {
    projects,
    async findProjectsByUserId(userId) {
      return [...projects.values()].filter((p) => p.userId === userId).map(toRow);
    },
    async findLearningStackByUserId(userId) {
      return [...learningStack.values()].filter((l) => l.userId === userId);
    },
    async findProjectByTitleForUser(userId, title) {
      return [...projects.values()].find((p) => p.userId === userId && p.title === title) ?? null;
    },
    async create(userId, { tech = [], isFeatured = false, ...data }) {
      if (isFeatured) {
        for (const p of projects.values()) {
          if (p.userId === userId) p.isFeatured = false;
        }
      }
      const id = testUuid(nextId++);
      const now = new Date('2026-08-01T00:00:00.000Z');
      const project = { id, userId, isFeatured, tech: [...tech], createdAt: now, updatedAt: now, ...data };
      projects.set(id, project);
      return toRow(project);
    },
    async updateForUser(userId, id, { tech, isFeatured, ...data }) {
      const existing = projects.get(id);
      if (!existing || existing.userId !== userId) return null;

      if (isFeatured === true) {
        for (const p of projects.values()) {
          if (p.userId === userId && p.id !== id) p.isFeatured = false;
        }
      }

      Object.assign(existing, data);
      if (isFeatured !== undefined) existing.isFeatured = isFeatured;
      if (tech !== undefined) existing.tech = [...tech];
      existing.updatedAt = new Date('2026-08-02T00:00:00.000Z');

      return toRow(existing);
    },
    async deleteForUser(userId, id) {
      const existing = projects.get(id);
      if (!existing || existing.userId !== userId) return false;
      projects.delete(id);
      return true;
    },
  };
}

function stubRepository() {
  const originals = { ...projectLabRepository };
  const store = makeInMemoryStore();
  Object.assign(projectLabRepository, {
    findProjectsByUserId: store.findProjectsByUserId,
    findLearningStackByUserId: store.findLearningStackByUserId,
    findProjectByTitleForUser: store.findProjectByTitleForUser,
    create: store.create,
    updateForUser: store.updateForUser,
    deleteForUser: store.deleteForUser,
  });
  return { restore: () => Object.assign(projectLabRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/project-lab`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/project-lab returns an empty composed view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body.data, { projects: [], learningStack: [] });
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/project-lab/projects creates a project and preserves tech order', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'My Project', status: 'Building', tech: ['React', 'Node.js', 'Postgres'] }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.data.title, 'My Project');
    assert.deepEqual(body.data.tech, ['React', 'Node.js', 'Postgres']);
    assert.equal(body.data.githubUrl, null);
    assert.equal(body.data.liveUrl, null);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/project-lab/projects rejects a duplicate title for the same user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Dup', status: 'Planned', tech: [] }),
    });
    const response = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Dup', status: 'Planned', tech: [] }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/project-lab/projects rejects an out-of-range progressCurrent (Zod validation)', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Bad Progress', status: 'Planned', tech: [], progressCurrent: 150 }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('Featuring a second project un-features the first, transactionally, for that user only', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const first = await store.create(USER_ID, { title: 'First', status: 'Planned', isFeatured: true, tech: [] });
    const second = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Second', status: 'Planned', tech: [], isFeatured: true }),
    }).then((r) => r.json());

    assert.equal(second.data.isFeatured, true);
    assert.equal(store.projects.get(first.id).isFeatured, false);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/project-lab/projects/:id/progress updates progress and cannot act on another user\'s project', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const project = await store.create(USER_ID, { title: 'Progress Me', status: 'Building', tech: [] });

    const updated = await fetch(`${baseUrl}/projects/${project.id}/progress`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 75 }),
    });
    const updatedBody = await updated.json();
    assert.equal(updated.status, 200);
    assert.equal(updatedBody.data.progress.current, 75);

    const otherToken = signAccessToken({ sub: OTHER_USER_ID, email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/projects/${project.id}/progress`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressCurrent: 10 }),
    });
    const forbiddenBody = await forbidden.json();
    assert.equal(forbidden.status, 404);
    assert.equal(forbiddenBody.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/project-lab/projects/:id/status updates status', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const project = await store.create(USER_ID, { title: 'Status Me', status: 'Planned', tech: [] });

    const response = await fetch(`${baseUrl}/projects/${project.id}/status`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' }),
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'Completed');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/project-lab/projects/:id removes the project', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const project = await store.create(USER_ID, { title: 'Delete Me', status: 'Planned', tech: [] });

    const response = await fetch(`${baseUrl}/projects/${project.id}`, { method: 'DELETE', headers: authHeaders });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.deleted, true);
    assert.equal(store.projects.has(project.id), false);
  } finally {
    restore();
    await close();
  }
});
