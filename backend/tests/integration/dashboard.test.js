import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createApp } from '../../src/app.js';
import { dashboardRepository } from '../../src/repositories/dashboard.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

/**
 * Real integration test for GET /api/v1/dashboard — exercises the full
 * pipeline (HTTP -> auth middleware -> controller -> service -> mapper ->
 * response envelope) without requiring a live database.
 *
 * dashboardRepository is a plain exported singleton object
 * (`export const dashboardRepository = new DashboardRepository()`), so
 * its methods can be swapped for fakes directly — no module-mocking flag
 * needed. This is a deliberate substitute for a real DB-backed test; once
 * a test database exists, this same test can be rewritten to seed real
 * rows via Prisma instead of stubbing the repository.
 */

const TODAY = new Date();
TODAY.setUTCHours(0, 0, 0, 0);

function stubDashboardRepository() {
  const originals = { ...dashboardRepository };

  dashboardRepository.findUserWithStats = async () => ({
    id: 'user-1',
    name: 'Sanskriti',
    avatarUrl: null,
    title: 'Aspiring Software Engineer',
    targetRole: 'SDE 2027',
    targetCompany: 'Product Based Companies',
    joinedDate: new Date('2026-03-20T00:00:00.000Z'),
    level: 14,
    xp: 8420,
    xpToNextLevel: 10000,
    streakCurrent: 23,
    streakLongest: 31,
    overallProgress: 42,
    stats: {
      problemsSolvedCurrent: 213,
      projectsBuiltCurrent: 3,
      hoursCodedCurrent: 312,
      interviewsTakenCurrent: 8,
    },
  });
  dashboardRepository.findProgressAreas = async () => [
    { key: 'dsa', title: 'DSA', subtitle: 'DSA', progressCurrent: 58, iconKey: 'code2', color: 'emerald', stats: {}, recentActivity: null },
  ];
  dashboardRepository.findMissionsForDate = async () => [
    { id: 'm1', title: 'Solve 2 problems', category: 'dsa', xp: 50, completed: true, progressCurrent: 100 },
  ];
  dashboardRepository.findAchievements = async () => [
    { id: 'a1', title: 'Week Warrior', description: '7-day streak', icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15') },
  ];
  dashboardRepository.findWeeklyActivity = async () => [
    { activityDate: TODAY, dsaCount: 2, devCount: 1, csCount: 1, hours: 2 },
  ];
  dashboardRepository.findSkills = async () => [
    { name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 },
  ];
  dashboardRepository.findContributionEntries = async () => [{ entryDate: TODAY, intensity: 4 }];
  dashboardRepository.findCurrentFocus = async () => ({
    learning: [{ title: 'DSA', topics: ['Graphs'] }],
    building: [{ text: 'Mission SDE Dashboard' }],
    milestones: [{ text: 'Reach 250 problems' }],
  });
  dashboardRepository.findJournalEntries = async () => [{ entryDate: TODAY, text: 'Practiced graphs' }];
  dashboardRepository.findUpcomingDeadlines = async () => [
    { id: 'd1', title: 'Reach 250 problems', category: 'DSA', type: 'goal', date: new Date('2026-08-31'), priority: 'high', linkedGoalId: null },
  ];

  return () => Object.assign(dashboardRepository, originals);
}

test('GET /api/v1/dashboard returns 401 without an access token', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const response = await fetch(`http://localhost:${port}/api/v1/dashboard`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'UNAUTHORIZED');

  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/v1/dashboard returns the full frontend-shaped view for an authenticated user', async () => {
  const restore = stubDashboardRepository();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const token = signAccessToken({ sub: 'user-1', email: 'demo@missionsde.dev' });

  try {
    const response = await fetch(`http://localhost:${port}/api/v1/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);

    const { data } = body;
    assert.deepEqual(
      Object.keys(data).sort(),
      [
        'achievements', 'contributionData', 'currentFocus', 'dailyMissions',
        'engineeringJournal', 'progressAreas', 'skills', 'stats', 'upcomingDeadlines',
        'user', 'weeklyActivity',
      ].sort()
    );

    assert.equal(data.user.name, 'Sanskriti');
    assert.equal(data.user.streak, 23);
    assert.equal(data.stats.problemsSolved, 213);
    assert.equal(data.progressAreas[0].id, 'dsa');
    assert.equal(data.contributionData.length, 364);
    assert.equal(data.achievements[0].date, '2026-03-15');
  } finally {
    restore();
    await new Promise((resolve) => server.close(resolve));
  }
});
