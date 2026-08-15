import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsCoreSubjectDefaults,
  buildDevRoadmapItemDefaults,
  buildDsaOverviewDefaults,
  buildDsaTargetDefaults,
  buildDsaTopicDefaults,
  buildInterviewChecklistDefaults,
  buildInterviewPrepAreaDefaults,
  buildProgressAreaDefaults,
  buildResumeProfileDefaults,
  buildResumeScoreDefaults,
  buildResumeSectionDefaults,
  buildUserStatsDefaults,
} from '../../src/utils/bootstrapDefaults.js';

test('bootstrap defaults: user stats begin at zero current progress with useful targets', () => {
  const stats = buildUserStatsDefaults('user-1');

  assert.equal(stats.userId, 'user-1');
  assert.equal(stats.problemsSolvedCurrent, 0);
  assert.equal(stats.projectsBuiltCurrent, 0);
  assert.equal(stats.hoursCodedCurrent, 0);
  assert.equal(stats.interviewsTakenCurrent, 0);
  assert.ok(stats.problemsSolvedTarget > 0);
  assert.ok(stats.projectsBuiltTarget > 0);
  assert.ok(stats.interviewsTakenTarget > 0);
});

test('bootstrap defaults: progress areas are structural and zero-progress', () => {
  const areas = buildProgressAreaDefaults('user-1');

  assert.deepEqual(areas.map((area) => area.key), ['dsa', 'development', 'cs-core', 'projects', 'career']);
  assert.ok(areas.every((area) => area.userId === 'user-1'));
  assert.ok(areas.every((area) => area.progressCurrent === 0));
  assert.ok(areas.every((area) => area.progressTarget === 100));
});

test('bootstrap defaults: DSA structure exists without solved problems', () => {
  const overview = buildDsaOverviewDefaults('user-1');
  const topics = buildDsaTopicDefaults('user-1');
  const targets = buildDsaTargetDefaults('user-1');

  assert.equal(overview.userId, 'user-1');
  assert.equal(overview.streakCurrent, 0);
  assert.ok(topics.length > 0);
  assert.ok(topics.every((topic) => topic.userId === 'user-1'));
  assert.ok(topics.every((topic) => topic.progressCurrent === 0));
  assert.ok(topics.every((topic) => topic.levelLabel === 'Beginner'));
  assert.ok(targets.length > 0);
  assert.ok(targets.every((target) => target.progressCurrent === 0));
});

test('bootstrap defaults: CS Core structure is planned and incomplete', () => {
  const subjects = buildCsCoreSubjectDefaults('user-1');
  const topics = subjects.flatMap((subject) => subject.topics);

  assert.ok(subjects.length > 0);
  assert.ok(subjects.every((subject) => subject.userId === 'user-1'));
  assert.ok(subjects.every((subject) => subject.progressCurrent === 0));
  assert.ok(topics.length > 0);
  assert.ok(topics.every((topic) => topic.status === 'Planned'));
});

test('bootstrap defaults: development roadmap items start planned with zero progress', () => {
  const items = buildDevRoadmapItemDefaults('user-1');

  assert.ok(items.length > 0);
  assert.ok(items.every((item) => item.userId === 'user-1'));
  assert.ok(items.every((item) => item.progressCurrent === 0));
  assert.ok(items.every((item) => item.status === 'Planned'));
});

test('bootstrap defaults: interview prep structure exists without companies or history', () => {
  const areas = buildInterviewPrepAreaDefaults('user-1');
  const checklist = buildInterviewChecklistDefaults('user-1');

  assert.ok(areas.length > 0);
  assert.ok(areas.every((area) => area.userId === 'user-1'));
  assert.ok(areas.every((area) => area.progressCurrent === 0));
  assert.ok(areas.flatMap((area) => area.topics).every((topic) => topic.status === 'Planned'));
  assert.ok(checklist.length > 0);
  assert.ok(checklist.every((item) => item.userId === 'user-1'));
  assert.ok(checklist.every((item) => item.completed === false));
});

test('bootstrap defaults: resume skeleton has identity only and zero scores', () => {
  const user = { id: 'user-1', name: 'New User', email: 'new@example.com' };
  const profile = buildResumeProfileDefaults(user);
  const score = buildResumeScoreDefaults(user.id);
  const sections = buildResumeSectionDefaults(user.id);

  assert.equal(profile.userId, user.id);
  assert.equal(profile.fullName, user.name);
  assert.equal(profile.email, user.email);
  assert.equal(profile.summary, null);
  assert.deepEqual(
    { overall: score.overall, ats: score.ats, impact: score.impact, completeness: score.completeness },
    { overall: 0, ats: 0, impact: 0, completeness: 0 }
  );
  assert.ok(sections.length > 0);
  assert.ok(sections.every((section) => section.status === 'Pending' && section.score === 0));
});
