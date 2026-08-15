export function calculateTopicProgress(topic) {
  if (topic.status === 'completed') return 100;
  if (topic.targetProblems <= 0) return 0;
  const problemProgress = Math.round(
    (topic.problemsSolved / topic.targetProblems) * 100
  );
  if (topic.status === 'learning') {
    return Math.min(99, Math.max(problemProgress, 10));
  }
  return Math.min(100, problemProgress);
}

export function calculateSectionProgress(topics) {
  if (!topics.length) return 0;
  const total = topics.reduce((sum, topic) => sum + calculateTopicProgress(topic), 0);
  return Math.round(total / topics.length);
}

export function calculateOverallProgress(sections) {
  const allTopics = sections.flatMap((section) => section.topics);
  return calculateSectionProgress(allTopics);
}

export function countTopicsByStatus(sections, status) {
  return sections
    .flatMap((section) => section.topics)
    .filter((topic) => topic.status === status).length;
}

export function countTotalProblems(sections) {
  return sections
    .flatMap((section) => section.topics)
    .reduce(
      (acc, topic) => ({
        solved: acc.solved + topic.problemsSolved,
        target: acc.target + topic.targetProblems,
      }),
      { solved: 0, target: 0 }
    );
}

export function filterSections(sections, { search = '', status = 'all' }) {
  const query = search.trim().toLowerCase();

  return sections
    .map((section) => {
      const topics = section.topics.filter((topic) => {
        const matchesStatus = status === 'all' || topic.status === status;
        if (!matchesStatus) return false;
        if (!query) return true;

        const inName = topic.name.toLowerCase().includes(query);
        const inSubtopics = topic.subtopics.some((sub) =>
          sub.toLowerCase().includes(query)
        );
        const inNotes = topic.notes?.toLowerCase().includes(query);

        return inName || inSubtopics || inNotes;
      });

      return { ...section, topics };
    })
    .filter((section) => section.topics.length > 0);
}
