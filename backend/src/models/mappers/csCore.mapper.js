const TOPIC_STATUSES = { COMPLETED: 'Completed', LEARNING: 'Learning', PLANNED: 'Planned' };

/**
 * Maps a CsCoreTopic row into the response shape. `status` is the
 * source of truth stored on the row — it is never re-derived.
 */
function mapTopic(row) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
  };
}

function mapTopicList(rows) {
  return rows.map(mapTopic);
}

/**
 * Derives a subject's own status from its topics' statuses, using the
 * same three-value vocabulary as CsCoreTopic.status so the frontend can
 * reuse one status-badge component for both. Not stored — always
 * computed from the topics actually logged, so it can never drift out
 * of sync.
 */
function deriveSubjectStatus(topics) {
  if (topics.length === 0) return TOPIC_STATUSES.PLANNED;
  if (topics.every((t) => t.status === TOPIC_STATUSES.COMPLETED)) return TOPIC_STATUSES.COMPLETED;
  if (topics.some((t) => t.status === TOPIC_STATUSES.LEARNING || t.status === TOPIC_STATUSES.COMPLETED)) {
    return TOPIC_STATUSES.LEARNING;
  }
  return TOPIC_STATUSES.PLANNED;
}

/**
 * Maps a CsCoreSubject row (with its `topics` included) into the response
 * shape. `completedTopics`/`totalTopics` and `status` are derived from
 * the included topics rather than stored counters. `progress` stays a
 * separately stored figure (progressCurrent/progressTarget) — same
 * pattern as DsaTopic — since subject mastery isn't required to track
 * 1:1 with raw topic-completion ratio.
 */
function mapSubject(row) {
  const topics = row.topics ?? [];
  const completedTopics = topics.filter((t) => t.status === TOPIC_STATUSES.COMPLETED).length;

  return {
    id: row.id,
    name: row.name,
    icon: row.icon ?? null,
    status: deriveSubjectStatus(topics),
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    completedTopics,
    totalTopics: topics.length,
    topics: mapTopicList(topics),
  };
}

function mapSubjectList(rows) {
  return rows.map(mapSubject);
}

/** Maps a CsCoreGoal row into the response shape. */
function mapGoal(row) {
  return {
    id: row.id,
    text: row.text,
  };
}

function mapGoalList(rows) {
  return rows.map(mapGoal);
}

/**
 * Finds the next topic to focus on: the first 'Learning' topic across
 * subjects (in stored order), falling back to the first 'Planned' topic
 * if none are currently in progress. Returns null once every topic is
 * completed (or there are no topics at all).
 */
function deriveCurrentFocus(subjects) {
  const findFirst = (status) => {
    for (const subject of subjects) {
      const topic = (subject.topics ?? []).find((t) => t.status === status);
      if (topic) return { subjectId: subject.id, subjectName: subject.name, topicId: topic.id, topicName: topic.name };
    }
    return null;
  };

  return findFirst(TOPIC_STATUSES.LEARNING) ?? findFirst(TOPIC_STATUSES.PLANNED);
}

/**
 * GET /api/v1/cs-core response — composed view for the whole CS Core
 * Academy page.
 *
 * `overallProgress`, `completedTopics`, `totalTopics`, and `currentFocus`
 * are all computed here from the actual subjects/topics rows rather than
 * read off a stored counter column, so they can never drift out of sync
 * with what's actually been logged (mirrors dsaJourney.mapper.js).
 *
 * @param {object} params
 * @param {Array} params.subjects - CsCoreSubject rows with `topics` included
 * @param {Array} params.goals - CsCoreGoal rows
 */
export function toCsCoreResponse({ subjects, goals }) {
  const allTopics = subjects.flatMap((s) => s.topics ?? []);
  const completedTopics = allTopics.filter((t) => t.status === TOPIC_STATUSES.COMPLETED).length;
  const totalTopics = allTopics.length;
  const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    overallProgress,
    totalSubjects: subjects.length,
    completedTopics,
    totalTopics,
    subjects: mapSubjectList(subjects),
    currentFocus: deriveCurrentFocus(subjects),
    goals: mapGoalList(goals),
  };
}

export { mapTopic, mapTopicList, mapSubject, mapSubjectList, mapGoal, mapGoalList, deriveSubjectStatus, deriveCurrentFocus };
