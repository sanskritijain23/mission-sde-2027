import {
  Layers,
  List,
  GitBranch,
  Zap,
  Boxes,
  Code2,
} from 'lucide-react';
import roadmapData from './dsaRoadmap.json';

export const DSA_META = roadmapData.meta;
export const DSA_SECTIONS = roadmapData.sections;

export const SECTION_ICONS = {
  Layers,
  List,
  GitBranch,
  Zap,
  Boxes,
  Code2,
};

export const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  ...DSA_META.statusOptions,
];

export function getSectionIcon(iconName) {
  return SECTION_ICONS[iconName] || Code2;
}

export function flattenTopics(sections) {
  return sections.flatMap((section) =>
    section.topics.map((topic) => ({
      ...topic,
      sectionId: section.id,
      sectionTitle: section.title,
    }))
  );
}
