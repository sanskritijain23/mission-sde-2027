import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toCsCoreResponse,
  mapTopic,
  mapSubject,
  deriveSubjectStatus,
  deriveCurrentFocus,
} from '../../src/models/mappers/csCore.mapper.js';

test('mapTopic: maps a topic row to its response shape', () => {
  const row = { id: 't1', name: 'Process Scheduling', status: 'Learning' };
  assert.deepEqual(mapTopic(row), { id: 't1', name: 'Process Scheduling', status: 'Learning' });
});

test('deriveSubjectStatus: Planned when there are no topics yet', () => {
  assert.equal(deriveSubjectStatus([]), 'Planned');
});

test('deriveSubjectStatus: Planned when every topic is Planned', () => {
  const topics = [{ status: 'Planned' }, { status: 'Planned' }];
  assert.equal(deriveSubjectStatus(topics), 'Planned');
});

test('deriveSubjectStatus: Learning when some (not all) topics are Completed/Learning', () => {
  const topics = [{ status: 'Completed' }, { status: 'Planned' }, { status: 'Planned' }];
  assert.equal(deriveSubjectStatus(topics), 'Learning');
});

test('deriveSubjectStatus: Completed only once every topic is Completed', () => {
  const topics = [{ status: 'Completed' }, { status: 'Completed' }];
  assert.equal(deriveSubjectStatus(topics), 'Completed');
});

test('mapSubject: derives completedTopics/totalTopics/status from included topics, keeps stored progress as-is', () => {
  const row = {
    id: 's1',
    name: 'Operating Systems',
    icon: 'cpu',
    progressCurrent: 38,
    progressTarget: 100,
    topics: [
      { id: 't1', name: 'Process Management', status: 'Completed' },
      { id: 't2', name: 'Process Scheduling', status: 'Learning' },
      { id: 't3', name: 'Virtual Memory', status: 'Planned' },
    ],
  };
  const result = mapSubject(row);
  assert.equal(result.completedTopics, 1);
  assert.equal(result.totalTopics, 3);
  assert.equal(result.status, 'Learning');
  assert.deepEqual(result.progress, { current: 38, target: 100 });
  assert.equal(result.topics.length, 3);
});

test('mapSubject: null icon defaults to null, not undefined', () => {
  const row = { id: 's1', name: 'DBMS', icon: null, progressCurrent: 0, progressTarget: 100, topics: [] };
  assert.equal(mapSubject(row).icon, null);
});

test('deriveCurrentFocus: picks the first Learning topic across subjects, in order', () => {
  const subjects = [
    { id: 's1', name: 'OS', topics: [{ id: 't1', name: 'Memory', status: 'Completed' }] },
    { id: 's2', name: 'DBMS', topics: [{ id: 't2', name: 'Indexing', status: 'Learning' }] },
  ];
  assert.deepEqual(deriveCurrentFocus(subjects), {
    subjectId: 's2',
    subjectName: 'DBMS',
    topicId: 't2',
    topicName: 'Indexing',
  });
});

test('deriveCurrentFocus: falls back to the first Planned topic when nothing is Learning', () => {
  const subjects = [
    { id: 's1', name: 'OS', topics: [{ id: 't1', name: 'Memory', status: 'Completed' }] },
    { id: 's2', name: 'DBMS', topics: [{ id: 't2', name: 'Sharding', status: 'Planned' }] },
  ];
  assert.deepEqual(deriveCurrentFocus(subjects), {
    subjectId: 's2',
    subjectName: 'DBMS',
    topicId: 't2',
    topicName: 'Sharding',
  });
});

test('deriveCurrentFocus: null once every topic is Completed', () => {
  const subjects = [{ id: 's1', name: 'OS', topics: [{ id: 't1', name: 'Memory', status: 'Completed' }] }];
  assert.equal(deriveCurrentFocus(subjects), null);
});

test('toCsCoreResponse: computes overallProgress from total completed/total topics across all subjects', () => {
  const subjects = [
    {
      id: 's1', name: 'OS', icon: 'cpu', progressCurrent: 38, progressTarget: 100,
      topics: [
        { id: 't1', name: 'A', status: 'Completed' },
        { id: 't2', name: 'B', status: 'Planned' },
      ],
    },
    {
      id: 's2', name: 'DBMS', icon: 'database', progressCurrent: 52, progressTarget: 100,
      topics: [
        { id: 't3', name: 'C', status: 'Completed' },
        { id: 't4', name: 'D', status: 'Completed' },
      ],
    },
  ];
  const goals = [{ id: 'g1', text: 'Finish OS module' }];

  const result = toCsCoreResponse({ subjects, goals });

  assert.equal(result.totalSubjects, 2);
  assert.equal(result.totalTopics, 4);
  assert.equal(result.completedTopics, 3);
  // 3/4 = 75%, not simply averaging each subject's stored progressCurrent
  assert.equal(result.overallProgress, 75);
  assert.deepEqual(result.goals, [{ id: 'g1', text: 'Finish OS module' }]);
});

test('toCsCoreResponse: zeroed-out empty state for a fresh user (no subjects/goals yet)', () => {
  const result = toCsCoreResponse({ subjects: [], goals: [] });
  assert.equal(result.overallProgress, 0);
  assert.equal(result.totalSubjects, 0);
  assert.equal(result.completedTopics, 0);
  assert.equal(result.totalTopics, 0);
  assert.deepEqual(result.subjects, []);
  assert.deepEqual(result.goals, []);
  assert.equal(result.currentFocus, null);
});
