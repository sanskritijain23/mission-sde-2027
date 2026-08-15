import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toProfileResponse,
  toScoresResponse,
  toSectionResponse,
  toSectionListResponse,
  toSkillListResponse,
  toImprovementResponse,
  toVersionResponse,
  toVersionListResponse,
  toResumeResponse,
} from '../../src/models/mappers/resume.mapper.js';

const UPDATED_AT = new Date('2026-08-10T09:00:00.000Z');
const CREATED_AT = new Date('2026-08-01T09:00:00.000Z');

test('toProfileResponse: derives resumeVersion from the Active version, not a stored column', () => {
  const profile = { fullName: 'Sanskriti', headline: null, email: null, phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, summary: null, updatedAt: UPDATED_AT };
  const versions = [
    { status: 'Draft', version: 'v0.9' },
    { status: 'Active', version: 'v1.2' },
    { status: 'Archived', version: 'v0.5' },
  ];
  const result = toProfileResponse(profile, versions);
  assert.equal(result.resumeVersion, 'v1.2');
});

test('toProfileResponse: resumeVersion is null when no version is Active', () => {
  const profile = { fullName: 'X', headline: null, email: null, phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, summary: null, updatedAt: UPDATED_AT };
  const result = toProfileResponse(profile, [{ status: 'Draft', version: 'v0.9' }]);
  assert.equal(result.resumeVersion, null);
});

test('toProfileResponse: lastUpdated is derived from updatedAt as an ISO string', () => {
  const profile = { fullName: 'X', headline: null, email: null, phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, summary: null, updatedAt: UPDATED_AT };
  const result = toProfileResponse(profile, []);
  assert.equal(result.lastUpdated, UPDATED_AT.toISOString());
});

test('toProfileResponse: handles a user with no profile row yet', () => {
  const result = toProfileResponse(null, [{ status: 'Active', version: 'v1.0' }]);
  assert.equal(result.fullName, null);
  assert.equal(result.lastUpdated, null);
  assert.equal(result.resumeVersion, 'v1.0');
});

test('toScoresResponse: defaults every score to 0 when no score row exists', () => {
  assert.deepEqual(toScoresResponse(null), { overall: 0, ats: 0, impact: 0, completeness: 0 });
});

test('toScoresResponse: maps stored score fields through unchanged', () => {
  const result = toScoresResponse({ overall: 72, ats: 60, impact: 80, completeness: 90 });
  assert.deepEqual(result, { overall: 72, ats: 60, impact: 80, completeness: 90 });
});

test('toSectionResponse / toSectionListResponse: maps id/name/status/score/order', () => {
  const rows = [
    { id: 's1', name: 'Experience', status: 'Complete', score: 90, order: 0 },
    { id: 's2', name: 'Education', status: 'Pending', score: 0, order: 1 },
  ];
  const result = toSectionListResponse(rows);
  assert.equal(result.length, 2);
  assert.deepEqual(result[0], { id: 's1', name: 'Experience', status: 'Complete', score: 90, order: 0 });
  assert.deepEqual(toSectionResponse(rows[1]), { id: 's2', name: 'Education', status: 'Pending', score: 0, order: 1 });
});

test('toSkillListResponse: flattens skill rows into a plain string array', () => {
  const rows = [{ id: 'k1', skill: 'React' }, { id: 'k2', skill: 'Node.js' }];
  assert.deepEqual(toSkillListResponse(rows), ['React', 'Node.js']);
});

test('toImprovementResponse: maps id/text/createdAt as an ISO string', () => {
  const result = toImprovementResponse({ id: 'i1', text: 'Add metrics to bullet points', createdAt: CREATED_AT });
  assert.deepEqual(result, { id: 'i1', text: 'Add metrics to bullet points', createdAt: CREATED_AT.toISOString() });
});

test('toVersionResponse / toVersionListResponse: maps id/name/version/status/timestamps', () => {
  const row = { id: 'v1', name: 'Software Engineer', version: 'v1.2', status: 'Active', createdAt: CREATED_AT, updatedAt: UPDATED_AT };
  const result = toVersionResponse(row);
  assert.equal(result.status, 'Active');
  assert.equal(result.createdAt, CREATED_AT.toISOString());
  assert.equal(result.updatedAt, UPDATED_AT.toISOString());
  assert.equal(toVersionListResponse([row]).length, 1);
});

test('toResumeResponse: composes profile/scores/sections/skills/improvements/versions into one view', () => {
  const record = {
    profile: { fullName: 'Sanskriti', headline: null, email: null, phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, summary: null, updatedAt: UPDATED_AT },
    score: { overall: 72, ats: 60, impact: 80, completeness: 90 },
    sections: [{ id: 's1', name: 'Experience', status: 'Complete', score: 90, order: 0 }],
    skills: [{ id: 'k1', skill: 'React' }],
    improvements: [{ id: 'i1', text: 'Add metrics', createdAt: CREATED_AT }],
    versions: [{ id: 'v1', name: 'SWE', version: 'v1.0', status: 'Active', createdAt: CREATED_AT, updatedAt: UPDATED_AT }],
  };
  const result = toResumeResponse(record);
  assert.equal(result.profile.fullName, 'Sanskriti');
  assert.equal(result.profile.resumeVersion, 'v1.0');
  assert.deepEqual(result.scores, { overall: 72, ats: 60, impact: 80, completeness: 90 });
  assert.equal(result.sections.length, 1);
  assert.deepEqual(result.skills, ['React']);
  assert.equal(result.improvements.length, 1);
  assert.equal(result.versions.length, 1);
});
