// Maps the backend's icon *keys* (strings, since components can't be
// sent over JSON — see backend models/mappers/dashboard.mapper.js) to
// the actual lucide-react components the UI renders.
import { Code2, Terminal, Cpu, FolderKanban, Briefcase, HelpCircle } from 'lucide-react';

const ICON_REGISTRY = {
  code2: Code2,
  terminal: Terminal,
  cpu: Cpu,
  'folder-kanban': FolderKanban,
  briefcase: Briefcase,
};

/** Resolves an icon key to its component, falling back to a generic icon for unknown keys. */
export function resolveIcon(iconKey) {
  return ICON_REGISTRY[iconKey] || HelpCircle;
}

// The backend's daily-mission `category` field is a lowercase slug
// (dsa/development/cs-core/career/projects) — see prisma/seed.js —
// while MissionCard's color lookup expects the frontend's original
// display labels (DSA/Development/CS Core/Career/Projects). Small
// boundary fix rather than changing MissionCard's public API.
const CATEGORY_LABELS = {
  dsa: 'DSA',
  development: 'Development',
  'cs-core': 'CS Core',
  career: 'Career',
  projects: 'Projects',
};

export function resolveCategoryLabel(categorySlug) {
  return CATEGORY_LABELS[categorySlug] || categorySlug;
}
