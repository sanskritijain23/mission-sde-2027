import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDashboardResponse } from '../../src/models/mappers/dashboard.mapper.js';

/**
 * Real unit tests for the Dashboard mapper — the first fully implemented
 * domain (Phase 3). These run with zero DB/network dependency, since the
 * mapper is a pure function: raw Prisma-shaped rows in, frontend-shaped
 * response out.
 */

const TODAY = new Date('2026-07-25T00:00:00.000Z');

function buildRawBundle(overrides = {}) {
  return {
    user: {
      id: 'user-1',
      name: 'Sanskriti',
      avatarUrl: null,
      title: 'Aspiring Software Engineer',
      targetRole: 'SDE 2027',
      targetCompany: 'Product Based Companies',
      joinedDate: new Date('2026-03-20T00:00:00.000Z'), // 128 days before TODAY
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
    },
    progressAreas: [
      { key: 'career', title: 'Career', subtitle: null, progressCurrent: 35, iconKey: 'briefcase', color: 'rose', stats: {}, recentActivity: null },
      { key: 'dsa', title: 'DSA', subtitle: 'Data Structures', progressCurrent: 58, iconKey: 'code2', color: 'emerald', stats: { solved: 213 }, recentActivity: 'Solved 3 today' },
    ],
    dailyMissions: [
      { id: 'm1', title: 'Solve 2 problems', category: 'dsa', xp: 50, completed: true, progressCurrent: 100 },
    ],
    achievements: [
      { id: 'a1', title: 'Week Warrior', description: '7-day streak', icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15T00:00:00.000Z') },
      { id: 'a2', title: 'Graph Master', description: 'All graph topics', icon: '🕸️', unlocked: false, unlockedDate: null },
    ],
    weeklyActivity: [
      { activityDate: new Date('2026-07-20T00:00:00.000Z'), dsaCount: 3, devCount: 2, csCount: 1, hours: 2.5 }, // Monday
    ],
    skills: [
      { name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 },
    ],
    contributionEntries: [
      { entryDate: TODAY, intensity: 4 },
    ],
    currentFocus: {
      learning: [{ title: 'DSA', topics: ['Graphs', 'DP'] }],
      building: [{ text: 'Mission SDE Dashboard' }],
      milestones: [{ text: 'Reach 250 problems' }],
    },
    journalEntries: [
      { entryDate: TODAY, text: 'Practiced graphs' },
      { entryDate: new Date('2026-07-24T00:00:00.000Z'), text: 'Solved DSA problems' }, // yesterday
      { entryDate: new Date('2026-07-27T00:00:00.000Z'), text: 'Revise OS concepts' }, // future -> "next"
    ],
    deadlines: [
      { id: 'd1', title: 'Reach 250 problems', category: 'DSA', type: 'goal', date: new Date('2026-08-31T00:00:00.000Z'), priority: 'high', linkedGoalId: null },
    ],
    today: TODAY,
    ...overrides,
  };
}

test('mapUser: renames fields and computes currentDay from joinedDate instead of a static number', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.equal(result.user.id, 'user-1');
  assert.equal(result.user.avatar, null); // avatarUrl -> avatar
  assert.equal(result.user.streak, 23); // streakCurrent -> streak
  assert.equal(result.user.longestStreak, 31); // streakLongest -> longestStreak
  // joined 2026-03-20, today 2026-07-25 -> 127 days elapsed + 1 = day 128
  assert.equal(result.user.currentDay, 128);
});

test('mapStats: flattens *_current fields to plain values', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.deepEqual(result.stats, {
    problemsSolved: 213,
    projectsBuilt: 3,
    hoursCoded: 312,
    interviewsTaken: 8,
  });
});

test('mapProgressAreas: reorders to the canonical order and renames key/iconKey', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.equal(result.progressAreas.length, 2);
  // 'dsa' should come before 'career' per PROGRESS_AREA_ORDER, even though
  // the raw input array had 'career' first.
  assert.equal(result.progressAreas[0].id, 'dsa');
  assert.equal(result.progressAreas[0].icon, 'code2');
  assert.equal(result.progressAreas[1].id, 'career');
});

test('mapAchievements: renames unlockedDate -> date, keeps emoji icon untouched', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.equal(result.achievements[0].date, '2026-03-15');
  assert.equal(result.achievements[0].icon, '🔥');
  assert.equal(result.achievements[1].date, null);
});

test('mapWeeklyActivity: derives day-of-week label from the stored date', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.equal(result.weeklyActivity[0].day, 'Mon');
  assert.equal(result.weeklyActivity[0].dsa, 3);
});

test('buildContributionGrid: always returns a full 364-day grid, defaulting missing days to 0', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.equal(result.contributionData.length, 364);
  const lastEntry = result.contributionData[result.contributionData.length - 1];
  assert.equal(lastEntry.date, '2026-07-25');
  assert.equal(lastEntry.intensity, 4); // matches the seeded entry for TODAY
  const someOtherDay = result.contributionData[0];
  assert.equal(someOtherDay.intensity, 0); // no entry seeded for that day
});

test('bucketJournalEntries: buckets by real date comparison instead of static labels', () => {
  const result = toDashboardResponse(buildRawBundle());
  assert.deepEqual(result.engineeringJournal.today, ['Practiced graphs']);
  assert.deepEqual(result.engineeringJournal.yesterday, ['Solved DSA problems']);
  assert.deepEqual(result.engineeringJournal.next, ['Revise OS concepts']);
});

test('mapDeadlines: computes daysRemaining dynamically instead of a static countdown', () => {
  const result = toDashboardResponse(buildRawBundle());
  // 2026-08-31 minus 2026-07-25 = 37 days
  assert.equal(result.upcomingDeadlines[0].daysRemaining, 37);
});

test('mapDeadlines: an overdue deadline produces a negative daysRemaining (honest, not clamped)', () => {
  const overdue = buildRawBundle({
    deadlines: [
      { id: 'd2', title: 'Past due', category: 'DSA', type: 'goal', date: new Date('2026-07-20T00:00:00.000Z'), priority: 'high', linkedGoalId: null },
    ],
  });
  const result = toDashboardResponse(overdue);
  assert.equal(result.upcomingDeadlines[0].daysRemaining, -5);
});
