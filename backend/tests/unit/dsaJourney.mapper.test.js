import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDsaJourneyResponse } from '../../src/models/mappers/dsaJourney.mapper.js';

function makeGroupByRow(difficulty, count) {
  return { difficulty, _count: { _all: count } };
}

function makeTopicRow(overrides = {}) {
  return {
    id: 't1', name: 'Arrays & Hashing', progressCurrent: 80, progressTarget: 100,
    levelLabel: 'Expert', focus: null, _count: { problems: 5 },
    ...overrides,
  };
}

function makeProblemRow(overrides = {}) {
  return {
    id: 'p1', title: 'Two Sum', difficulty: 'Easy', status: 'Solved',
    topic: { name: 'Arrays & Hashing' }, solvedDate: new Date('2026-08-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeTargetRow(overrides = {}) {
  return {
    id: 'g1', title: 'Finish DP set', progressCurrent: 38, progressTarget: 100, priority: 'high',
    ...overrides,
  };
}

test('toDsaJourneyResponse: totalProblemsSolved is used directly for both currentGoal.current and ultimateGoal.current (single source of truth)', () => {
  const result = toDsaJourneyResponse({
    overview: { currentGoalTarget: 250, problemsSolvedTarget: 500, streakCurrent: 12 },
    totalProblemsSolved: 213,
    difficultyGroups: [],
    topics: [],
    recentProblems: [],
    targets: [],
  });
  assert.equal(result.totalProblemsSolved, 213);
  assert.deepEqual(result.currentGoal, { current: 213, target: 250 });
  assert.deepEqual(result.ultimateGoal, { current: 213, target: 500 });
});

test('toDsaJourneyResponse: defaults goal targets and streak to 0 when the user has no DsaOverview row yet', () => {
  const result = toDsaJourneyResponse({
    overview: null,
    totalProblemsSolved: 0,
    difficultyGroups: [],
    topics: [],
    recentProblems: [],
    targets: [],
  });
  assert.deepEqual(result.currentGoal, { current: 0, target: 0 });
  assert.deepEqual(result.ultimateGoal, { current: 0, target: 0 });
  assert.deepEqual(result.streak, { current: 0 });
});

test('toDsaJourneyResponse: difficultyBreakdown fills in 0 for any difficulty with no solved problems', () => {
  const result = toDsaJourneyResponse({
    overview: { currentGoalTarget: 0, problemsSolvedTarget: 0, streakCurrent: 0 },
    totalProblemsSolved: 3,
    difficultyGroups: [makeGroupByRow('Easy', 2), makeGroupByRow('Medium', 1)],
    topics: [],
    recentProblems: [],
    targets: [],
  });
  assert.deepEqual(result.difficultyBreakdown, { easy: 2, medium: 1, hard: 0 });
});

test('toDsaJourneyResponse: topic solvedCount comes from the derived _count.problems, not a stored field', () => {
  const result = toDsaJourneyResponse({
    overview: { currentGoalTarget: 0, problemsSolvedTarget: 0, streakCurrent: 0 },
    totalProblemsSolved: 5,
    difficultyGroups: [],
    topics: [makeTopicRow({ _count: { problems: 7 } })],
    recentProblems: [],
    targets: [],
  });
  assert.equal(result.topics[0].solvedCount, 7);
  assert.deepEqual(result.topics[0].progress, { current: 80, target: 100 });
});

test('toDsaJourneyResponse: recentProblems maps the joined topic.name and formats solvedDate as YYYY-MM-DD', () => {
  const result = toDsaJourneyResponse({
    overview: { currentGoalTarget: 0, problemsSolvedTarget: 0, streakCurrent: 0 },
    totalProblemsSolved: 1,
    difficultyGroups: [],
    topics: [],
    recentProblems: [makeProblemRow()],
    targets: [],
  });
  assert.equal(result.recentProblems[0].topic, 'Arrays & Hashing');
  assert.equal(result.recentProblems[0].solvedDate, '2026-08-01');
});

test('toDsaJourneyResponse: nextTargets maps DsaTarget rows with nested progress', () => {
  const result = toDsaJourneyResponse({
    overview: { currentGoalTarget: 0, problemsSolvedTarget: 0, streakCurrent: 0 },
    totalProblemsSolved: 0,
    difficultyGroups: [],
    topics: [],
    recentProblems: [],
    targets: [makeTargetRow()],
  });
  assert.deepEqual(result.nextTargets[0], {
    id: 'g1', title: 'Finish DP set', progress: { current: 38, target: 100 }, priority: 'high',
  });
});
