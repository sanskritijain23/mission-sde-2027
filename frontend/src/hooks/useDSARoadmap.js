import { useState, useEffect, useCallback, useMemo } from 'react';
import { DSA_SECTIONS } from '../data/dsaRoadmap';
import {
  calculateOverallProgress,
  countTopicsByStatus,
  countTotalProblems,
  filterSections,
} from '../utils/dsaProgress';

const STORAGE_KEY = 'mission-sde-dsa-progress';

function loadProgressOverrides() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return {};
}

function saveProgressOverrides(overrides) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
}

function mergeSectionsWithProgress(baseSections, overrides) {
  return baseSections.map((section) => ({
    ...section,
    topics: section.topics.map((topic) => ({
      ...topic,
      ...(overrides[topic.id] || {}),
    })),
  }));
}

export function useDSARoadmap() {
  const [overrides, setOverrides] = useState(loadProgressOverrides);

  const sections = useMemo(
    () => mergeSectionsWithProgress(DSA_SECTIONS, overrides),
    [overrides]
  );

  useEffect(() => {
    saveProgressOverrides(overrides);
  }, [overrides]);

  const updateTopic = useCallback((topicId, updates) => {
    setOverrides((prev) => ({
      ...prev,
      [topicId]: { ...prev[topicId], ...updates },
    }));
  }, []);

  const stats = useMemo(() => {
    const problems = countTotalProblems(sections);
    return {
      overallProgress: calculateOverallProgress(sections),
      completed: countTopicsByStatus(sections, 'completed'),
      learning: countTopicsByStatus(sections, 'learning'),
      notStarted: countTopicsByStatus(sections, 'not-started'),
      totalTopics: sections.flatMap((s) => s.topics).length,
      problemsSolved: problems.solved,
      targetProblems: problems.target,
    };
  }, [sections]);

  const getFilteredSections = useCallback(
    (search, status) => filterSections(sections, { search, status }),
    [sections]
  );

  return {
    sections,
    stats,
    updateTopic,
    getFilteredSections,
  };
}
