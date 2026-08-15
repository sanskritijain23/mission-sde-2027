import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toAnalyticsResponse,
  mapQuickStats,
  mapDsaProgress,
  mapGrowthTracks,
  deriveOverallGrowth,
  mapWeeklyActivity,
  mapSkillMastery,
  mapAchievements,
  mapAchievementsTimeline,
} from '../../src/models/mappers/analytics.mapper.js';

function makeGroupByRow(difficulty, count) {
  return { difficulty, _count: { _all: count } };
}

function buildRawBundle(overrides = {}) {
  return {
    user: {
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
    },
    dsaOverview: { problemsSolvedTarget: 300, currentGoalTarget: 250, streakCurrent: 5 },
    dsaTotalSolved: 213,
    dsaDifficultyGroups: [makeGroupByRow('Easy', 100), makeGroupByRow('Medium', 90), makeGroupByRow('Hard', 23)],
    growthTracks: [
      { key: 'career', title: 'Career', progressCurrent: 35, progressTarget: 100, color: 'rose', iconKey: 'briefcase' },
      { key: 'dsa', title: 'DSA', progressCurrent: 58, progressTarget: 100, color: 'emerald', iconKey: 'code2' },
    ],
    weeklyActivity: [
      { activityDate: new Date('2026-07-20T00:00:00.000Z'), dsaCount: 3, devCount: 2, csCount: 1, hours: 2.5 }, // Monday
    ],
    skills: [{ name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 }],
    achievements: [
      { id: 'a1', title: 'Week Warrior', description: '7-day streak', icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15T00:00:00.000Z') },
      { id: 'a2', title: 'Century Club', description: '100 problems', icon: '💯', unlocked: true, unlockedDate: new Date('2026-05-01T00:00:00.000Z') },
      { id: 'a3', title: 'Graph Master', description: 'All graph topics', icon: '🕸️', unlocked: false, unlockedDate: null },
    ],
    ...overrides,
  };
}

test('mapQuickStats: maps current/target pairs from UserStats, defaulting a missing row to zeros', () => {
  const result = mapQuickStats({
    problemsSolvedCurrent: 213, problemsSolvedTarget: 300,
    projectsBuiltCurrent: 3, projectsBuiltTarget: 6,
    hoursCodedCurrent: 312, hoursCodedTarget: 500,
    interviewsTakenCurrent: 8, interviewsTakenTarget: 15,
  });
  assert.deepEqual(result.problemsSolved, { current: 213, target: 300 });
  assert.deepEqual(result.hoursCoded, { current: 312, target: 500 });

  const empty = mapQuickStats(null);
  assert.deepEqual(empty.problemsSolved, { current: 0, target: 0 });
});

test('mapDsaProgress: derives totalSolved/difficultyBreakdown from counts, not a stored column', () => {
  const result = mapDsaProgress({
    overview: { problemsSolvedTarget: 300, streakCurrent: 5 },
    totalSolved: 213,
    difficultyGroups: [makeGroupByRow('Easy', 100), makeGroupByRow('Medium', 90), makeGroupByRow('Hard', 23)],
  });
  assert.equal(result.totalSolved, 213);
  assert.deepEqual(result.difficultyBreakdown, { easy: 100, medium: 90, hard: 23 });
  assert.equal(result.goal.target, 300);
  assert.equal(result.streak, 5);
});

test('mapDsaProgress: handles a missing DsaOverview gracefully', () => {
  const result = mapDsaProgress({ overview: null, totalSolved: 0, difficultyGroups: [] });
  assert.equal(result.goal.target, 0);
  assert.equal(result.streak, 0);
  assert.deepEqual(result.difficultyBreakdown, { easy: 0, medium: 0, hard: 0 });
});

test('mapGrowthTracks: orders known keys (dsa, development, cs-core, projects, career) before extras', () => {
  const result = mapGrowthTracks([
    { key: 'career', title: 'Career', progressCurrent: 35, progressTarget: 100, color: 'rose', iconKey: 'briefcase' },
    { key: 'dsa', title: 'DSA', progressCurrent: 58, progressTarget: 100, color: 'emerald', iconKey: 'code2' },
  ]);
  assert.deepEqual(result.map((t) => t.id), ['dsa', 'career']);
  assert.deepEqual(result[0].progress, { current: 58, target: 100 });
});

test('deriveOverallGrowth: weighted completion ratio across tracks, not a flat average', () => {
  const result = deriveOverallGrowth([
    { progressCurrent: 50, progressTarget: 100 },
    { progressCurrent: 10, progressTarget: 100 },
  ]);
  assert.equal(result, 30); // (50+10)/(100+100) = 30%
});

test('deriveOverallGrowth: returns 0 for a user with no growth tracks yet', () => {
  assert.equal(deriveOverallGrowth([]), 0);
});

test('deriveOverallGrowth: clamps to [0, 100]', () => {
  assert.equal(deriveOverallGrowth([{ progressCurrent: 150, progressTarget: 100 }]), 100);
});

test('mapWeeklyActivity: maps activityDate to a weekday name using real dates', () => {
  const result = mapWeeklyActivity([
    { activityDate: new Date('2026-07-20T00:00:00.000Z'), dsaCount: 3, devCount: 2, csCount: 1, hours: 2.5 },
  ]);
  assert.equal(result[0].day, 'Mon');
  assert.equal(result[0].hours, 2.5);
});

test('mapSkillMastery: renames levelCurrent to level', () => {
  const result = mapSkillMastery([{ name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 }]);
  assert.deepEqual(result, [{ name: 'Arrays & Hashing', level: 85, category: 'DSA' }]);
});

test('mapAchievements: counts unlocked vs total and maps unlockedDate to ISO date', () => {
  const result = mapAchievements([
    { id: 'a1', title: 'Week Warrior', description: null, icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15T00:00:00.000Z') },
    { id: 'a2', title: 'Graph Master', description: null, icon: '🕸️', unlocked: false, unlockedDate: null },
  ]);
  assert.equal(result.unlockedCount, 1);
  assert.equal(result.total, 2);
  assert.equal(result.items[0].date, '2026-03-15');
  assert.equal(result.items[1].date, null);
});

test('mapAchievementsTimeline: includes only unlocked achievements, most recent first', () => {
  const result = mapAchievementsTimeline([
    { id: 'a1', title: 'Week Warrior', description: null, icon: '🔥', unlocked: true, unlockedDate: new Date('2026-03-15T00:00:00.000Z') },
    { id: 'a2', title: 'Century Club', description: null, icon: '💯', unlocked: true, unlockedDate: new Date('2026-05-01T00:00:00.000Z') },
    { id: 'a3', title: 'Graph Master', description: null, icon: '🕸️', unlocked: false, unlockedDate: null },
  ]);
  assert.equal(result.length, 2);
  assert.deepEqual(result.map((r) => r.id), ['a2', 'a1']); // newest first
});

test('mapAchievementsTimeline: empty-data behavior returns an empty array', () => {
  assert.deepEqual(mapAchievementsTimeline([]), []);
});

test('toAnalyticsResponse: composes the full frontend-shaped Analytics view', () => {
  const result = toAnalyticsResponse(buildRawBundle());

  assert.deepEqual(
    Object.keys(result).sort(),
    [
      'achievements', 'achievementsTimeline', 'dsaProgress', 'growthTracks',
      'overallGrowth', 'quickStats', 'skillMastery', 'streak', 'weeklyActivity',
    ].sort()
  );

  assert.equal(result.quickStats.problemsSolved.current, 213);
  assert.equal(result.dsaProgress.totalSolved, 213);
  assert.equal(result.streak.current, 23);
  assert.equal(result.streak.longest, 31);
  assert.equal(result.overallGrowth, Math.round(((35 + 58) / 200) * 100));
  assert.equal(result.growthTracks.length, 2);
  assert.equal(result.weeklyActivity[0].day, 'Mon');
  assert.equal(result.skillMastery[0].name, 'Arrays & Hashing');
  assert.equal(result.achievements.unlockedCount, 2);
  assert.equal(result.achievementsTimeline.length, 2);
});

test('toAnalyticsResponse: empty-data behavior stays well-formed for a brand-new user', () => {
  const result = toAnalyticsResponse(
    buildRawBundle({
      user: { id: 'user-2', streakCurrent: 0, streakLongest: 0, stats: null },
      dsaOverview: null,
      dsaTotalSolved: 0,
      dsaDifficultyGroups: [],
      growthTracks: [],
      weeklyActivity: [],
      skills: [],
      achievements: [],
    })
  );

  assert.equal(result.overallGrowth, 0);
  assert.deepEqual(result.growthTracks, []);
  assert.deepEqual(result.weeklyActivity, []);
  assert.deepEqual(result.skillMastery, []);
  assert.equal(result.achievements.total, 0);
  assert.deepEqual(result.achievementsTimeline, []);
});
