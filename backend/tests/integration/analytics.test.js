import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { analyticsRepository } from '../../src/repositories/analytics.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration test for GET /api/v1/analytics — exercises the full
 * pipeline (HTTP -> auth middleware -> controller -> service -> mapper ->
 * response envelope) without requiring a live database.
 *
 * analyticsRepository is a plain exported singleton object, so its
 * methods can be swapped for fakes directly — no module-mocking flag
 * needed. Same substitution pattern as tests/integration/dashboard.test.js.
 */

const TODAY = new Date();
TODAY.setUTCHours(0, 0, 0, 0);

function stubAnalyticsRepository() {
  const originals = { ...analyticsRepository };

  analyticsRepository.findUserWithStats = async () => ({
    id: 'user-1',
    streakCurrent: 23,
    streakLongest: 31,
    stats: {
      problemsSolvedCurrent: 213,
      problemsSolvedTarget: 300,
      projectsBuiltCurrent: 3,
      projectsBuiltTarget: 6,
      hoursCodedCurrent: 312,
      hoursCodedTarget: 500,
      interviewsTakenCurrent: 8,
      interviewsTakenTarget: 15,
    },
  });
  analyticsRepository.findDsaOverview = async () => ({
    problemsSolvedTarget: 300,
    currentGoalTarget: 250,
    streakCurrent: 5,
  });
  analyticsRepository.countDsaSolved = async () => 213;
  analyticsRepository.countDsaByDifficulty = async () => [
    { difficulty: 'Easy', _count: { _all: 100 } },
    { difficulty: 'Medium', _count: { _all: 90 } },
    { difficulty: 'Hard', _count: { _all: 23 } },
  ];
  analyticsRepository.findGrowthTracks = async () => [
    { key: 'dsa', title: 'DSA', progressCurrent: 58, progressTarget: 100, color: 'emerald', iconKey: 'code2' },
    { key: 'career', title: 'Career', progressCurrent: 35, progressTarget: 100, color: 'rose', iconKey: 'briefcase' },
  ];
  analyticsRepository.findWeeklyActivity = async () => [
    { activityDate: TODAY, dsaCount: 2, devCount: 1, csCount: 1, hours: 2 },
  ];
  analyticsRepository.findSkills = async () => [
    { name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 },
  ];
  analyticsRepository.findAchievements = async () => [
    { id: 'a1', title: 'Week Warrior', description: '7-day streak', icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15') },
    { id: 'a2', title: 'Graph Master', description: 'All graph topics', icon: '🕸️', unlocked: false, unlockedDate: null },
  ];

  return () => Object.assign(analyticsRepository, originals);
}

test('GET /api/v1/analytics returns 401 without an access token', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const response = await fetch(`http://localhost:${port}/api/v1/analytics`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'UNAUTHORIZED');

  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/v1/analytics returns the full frontend-shaped, user-scoped view for an authenticated user', async () => {
  const restore = stubAnalyticsRepository();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const token = signAccessToken({ sub: 'user-1', email: 'demo@missionsde.dev' });

  try {
    const response = await fetch(`http://localhost:${port}/api/v1/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);

    const { data } = body;
    assert.deepEqual(
      Object.keys(data).sort(),
      [
        'achievements', 'achievementsTimeline', 'dsaProgress', 'growthTracks',
        'overallGrowth', 'quickStats', 'skillMastery', 'streak', 'weeklyActivity',
      ].sort()
    );

    assert.equal(data.quickStats.problemsSolved.current, 213);
    assert.equal(data.dsaProgress.totalSolved, 213);
    assert.deepEqual(data.dsaProgress.difficultyBreakdown, { easy: 100, medium: 90, hard: 23 });
    assert.equal(data.streak.current, 23);
    assert.equal(data.growthTracks[0].id, 'dsa');
    assert.equal(data.achievements.unlockedCount, 1);
    assert.equal(data.achievementsTimeline.length, 1);
  } finally {
    restore();
    await new Promise((resolve) => server.close(resolve));
  }
});
