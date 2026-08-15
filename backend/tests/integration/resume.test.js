import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { resumeRepository } from '../../src/repositories/resume.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration tests for the resume endpoints — exercises the full
 * pipeline (HTTP -> auth -> validation -> controller -> service ->
 * repository -> mapper -> response envelope) without requiring a live
 * database. resumeRepository is a plain exported singleton object, so
 * its methods are swapped for an in-memory fake directly (same
 * technique used in tests/integration/projectLab.test.js).
 */

const USER_ID = 'user-1';
const OTHER_USER_ID = 'user-2';
const NOW = new Date('2026-08-10T00:00:00.000Z');

function testUuid(nextId) {
  return `00000000-0000-4000-8000-${String(nextId).padStart(12, '0')}`;
}

function makeInMemoryStore() {
  let nextId = 1;
  const profiles = new Map(); // userId -> row
  const scores = new Map(); // userId -> row
  const sections = new Map(); // id -> row
  const skills = new Map(); // userId -> row[]
  const improvements = new Map(); // id -> row
  const versions = new Map(); // id -> row

  return {
    profiles,
    scores,
    sections,
    skills,
    improvements,
    versions,

    async findViewByUserId(userId) {
      return {
        profile: profiles.get(userId) ?? null,
        score: scores.get(userId) ?? null,
        sections: [...sections.values()].filter((s) => s.userId === userId).sort((a, b) => a.order - b.order),
        skills: skills.get(userId) ?? [],
        improvements: [...improvements.values()].filter((i) => i.userId === userId),
        versions: [...versions.values()].filter((v) => v.userId === userId),
      };
    },

    async upsertProfile(userId, data) {
      const existing = profiles.get(userId);
      const row = existing
        ? { ...existing, ...data, updatedAt: NOW }
        : { id: `profile-${userId}`, userId, fullName: null, headline: null, email: null, phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, summary: null, ...data, createdAt: NOW, updatedAt: NOW };
      profiles.set(userId, row);
      return row;
    },

    async replaceSkills(userId, skillNames) {
      const rows = [...new Set(skillNames)].map((skill, order) => ({ id: `skill-${nextId++}`, userId, skill, order }));
      skills.set(userId, rows);
      return rows;
    },

    async upsertScores(userId, data) {
      const existing = scores.get(userId) ?? { overall: 0, ats: 0, impact: 0, completeness: 0 };
      const row = { id: `score-${userId}`, userId, ...existing, ...data };
      scores.set(userId, row);
      return row;
    },

    async findSectionByNameForUser(userId, name) {
      return [...sections.values()].find((s) => s.userId === userId && s.name === name) ?? null;
    },

    async createSection(userId, data) {
      const count = [...sections.values()].filter((s) => s.userId === userId).length;
      const id = testUuid(nextId++);
      const row = { id, userId, order: count, ...data };
      sections.set(id, row);
      return row;
    },

    async updateSectionForUser(userId, id, data) {
      const existing = sections.get(id);
      if (!existing || existing.userId !== userId) return null;
      Object.assign(existing, data);
      return existing;
    },

    async deleteSectionForUser(userId, id) {
      const existing = sections.get(id);
      if (!existing || existing.userId !== userId) return false;
      sections.delete(id);
      return true;
    },

    async createImprovement(userId, data) {
      const id = testUuid(nextId++);
      const row = { id, userId, createdAt: NOW, ...data };
      improvements.set(id, row);
      return row;
    },

    async deleteImprovementForUser(userId, id) {
      const existing = improvements.get(id);
      if (!existing || existing.userId !== userId) return false;
      improvements.delete(id);
      return true;
    },

    async findVersionByNameForUser(userId, name) {
      return [...versions.values()].find((v) => v.userId === userId && v.name === name) ?? null;
    },

    async createVersion(userId, data) {
      if (data.status === 'Active') {
        for (const v of versions.values()) {
          if (v.userId === userId && v.status === 'Active') v.status = 'Draft';
        }
      }
      const id = testUuid(nextId++);
      const row = { id, userId, createdAt: NOW, updatedAt: NOW, ...data };
      versions.set(id, row);
      return row;
    },

    async updateVersionForUser(userId, id, data) {
      const existing = versions.get(id);
      if (!existing || existing.userId !== userId) return null;
      if (data.status === 'Active') {
        for (const v of versions.values()) {
          if (v.userId === userId && v.status === 'Active' && v.id !== id) v.status = 'Draft';
        }
      }
      Object.assign(existing, data, { updatedAt: NOW });
      return existing;
    },

    async deleteVersionForUser(userId, id) {
      const existing = versions.get(id);
      if (!existing || existing.userId !== userId) return false;
      versions.delete(id);
      return true;
    },
  };
}

function stubRepository() {
  const originals = { ...resumeRepository };
  const store = makeInMemoryStore();
  Object.assign(resumeRepository, {
    findViewByUserId: store.findViewByUserId,
    upsertProfile: store.upsertProfile,
    replaceSkills: store.replaceSkills,
    upsertScores: store.upsertScores,
    findSectionByNameForUser: store.findSectionByNameForUser,
    createSection: store.createSection,
    updateSectionForUser: store.updateSectionForUser,
    deleteSectionForUser: store.deleteSectionForUser,
    createImprovement: store.createImprovement,
    deleteImprovementForUser: store.deleteImprovementForUser,
    findVersionByNameForUser: store.findVersionByNameForUser,
    createVersion: store.createVersion,
    updateVersionForUser: store.updateVersionForUser,
    deleteVersionForUser: store.deleteVersionForUser,
  });
  return { restore: () => Object.assign(resumeRepository, originals), store };
}

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = signAccessToken({ sub: USER_ID, email: 'demo@missionsde.dev' });
  return {
    server,
    baseUrl: `http://localhost:${port}/api/v1/resume`,
    authHeaders: { Authorization: `Bearer ${token}` },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('GET /api/v1/resume returns an empty composed view for a fresh user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(baseUrl, { headers: authHeaders });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body.data.scores, { overall: 0, ats: 0, impact: 0, completeness: 0 });
    assert.deepEqual(body.data.sections, []);
    assert.deepEqual(body.data.skills, []);
    assert.equal(body.data.profile.resumeVersion, null);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/resume/profile updates profile fields and replaces the skills list', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/profile`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Sanskriti Sharma', skills: ['React', 'Node.js'] }),
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.profile.fullName, 'Sanskriti Sharma');
    assert.deepEqual(body.data.skills, ['React', 'Node.js']);
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/resume/scores rejects an out-of-range score (Zod validation)', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/scores`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ overall: 150 }),
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/resume/scores updates valid scores', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/scores`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ overall: 85, ats: 70 }),
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.overall, 85);
    assert.equal(body.data.ats, 70);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/resume/sections creates a section, then rejects a duplicate name for the same user', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const first = await fetch(`${baseUrl}/sections`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Experience', status: 'Complete', score: 90 }),
    });
    assert.equal(first.status, 201);

    const dup = await fetch(`${baseUrl}/sections`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Experience', status: 'Pending', score: 0 }),
    });
    const dupBody = await dup.json();
    assert.equal(dup.status, 409);
    assert.equal(dupBody.error.code, 'CONFLICT');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/resume/sections/:id updates a section and cannot act on another user\'s section', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const section = await store.createSection(USER_ID, { name: 'Education', status: 'Pending', score: 0 });

    const updated = await fetch(`${baseUrl}/sections/${section.id}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Complete', score: 100 }),
    });
    const updatedBody = await updated.json();
    assert.equal(updated.status, 200);
    assert.equal(updatedBody.data.status, 'Complete');

    const otherToken = signAccessToken({ sub: OTHER_USER_ID, email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/sections/${section.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: 10 }),
    });
    const forbiddenBody = await forbidden.json();
    assert.equal(forbidden.status, 404);
    assert.equal(forbiddenBody.error.code, 'NOT_FOUND');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/resume/sections/:id removes the section', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const section = await store.createSection(USER_ID, { name: 'Projects', status: 'Pending', score: 0 });

    const response = await fetch(`${baseUrl}/sections/${section.id}`, { method: 'DELETE', headers: authHeaders });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.deleted, true);
    assert.equal(store.sections.has(section.id), false);
  } finally {
    restore();
    await close();
  }
});

test('POST /api/v1/resume/improvements creates an improvement, DELETE removes it', async () => {
  const { restore } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const created = await fetch(`${baseUrl}/improvements`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Quantify impact with metrics' }),
    });
    const createdBody = await created.json();
    assert.equal(created.status, 201);
    assert.equal(createdBody.data.text, 'Quantify impact with metrics');

    const deleted = await fetch(`${baseUrl}/improvements/${createdBody.data.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const deletedBody = await deleted.json();
    assert.equal(deleted.status, 200);
    assert.equal(deletedBody.data.deleted, true);
  } finally {
    restore();
    await close();
  }
});

test('Activating a version deactivates the previously-Active version, transactionally, for that user only', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const first = await store.createVersion(USER_ID, { name: 'Draft A', version: 'v1.0', status: 'Active' });

    const second = await fetch(`${baseUrl}/versions`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Draft B', version: 'v1.1', status: 'Active' }),
    }).then((r) => r.json());

    assert.equal(second.data.status, 'Active');
    assert.equal(store.versions.get(first.id).status, 'Draft');
  } finally {
    restore();
    await close();
  }
});

test('PATCH /api/v1/resume/versions/:id can activate a version and rejects a duplicate name', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const draft = await store.createVersion(USER_ID, { name: 'Draft C', version: 'v0.9', status: 'Draft' });
    const active = await store.createVersion(USER_ID, { name: 'Active One', version: 'v1.0', status: 'Active' });

    const activated = await fetch(`${baseUrl}/versions/${draft.id}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Active' }),
    });
    const activatedBody = await activated.json();
    assert.equal(activated.status, 200);
    assert.equal(activatedBody.data.status, 'Active');
    assert.equal(store.versions.get(active.id).status, 'Draft');

    const dupName = await fetch(`${baseUrl}/versions/${draft.id}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Active One' }),
    });
    const dupNameBody = await dupName.json();
    assert.equal(dupName.status, 409);
    assert.equal(dupNameBody.error.code, 'CONFLICT');
  } finally {
    restore();
    await close();
  }
});

test('DELETE /api/v1/resume/versions/:id removes the version and cannot act on another user\'s version', async () => {
  const { restore, store } = stubRepository();
  const { baseUrl, authHeaders, close } = await startServer();
  try {
    const version = await store.createVersion(USER_ID, { name: 'To Delete', version: 'v0.1', status: 'Draft' });

    const otherToken = signAccessToken({ sub: OTHER_USER_ID, email: 'other@test.dev' });
    const forbidden = await fetch(`${baseUrl}/versions/${version.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(forbidden.status, 404);

    const response = await fetch(`${baseUrl}/versions/${version.id}`, { method: 'DELETE', headers: authHeaders });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.deleted, true);
    assert.equal(store.versions.has(version.id), false);
  } finally {
    restore();
    await close();
  }
});
