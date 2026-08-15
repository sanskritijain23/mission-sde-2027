import { Code2, Terminal, Cpu, Briefcase } from 'lucide-react';

export const TASK_CATEGORIES = {
  dsa: {
    id: 'dsa',
    label: 'DSA',
    description: 'Data Structures & Algorithms',
    icon: Code2,
    color: 'emerald',
    suggestions: [
    'Solve 2 LeetCode problems',
    'Revise previous DSA notes',
    'Practice one DSA pattern',
    ],
  },
  development: {
    id: 'development',
    label: 'Development',
    description: 'Coding & Project Building',
    icon: Terminal,
    color: 'cyan',
    suggestions: ['Build Mission SDE 2027 feature',
    'Improve React component',],
  },
  'cs-core': {
    id: 'cs-core',
    label: 'CS Core',
    description: 'Computer Science Fundamentals',
    icon: Cpu,
    color: 'violet',
    suggestions: ['Revise OS/DBMS/CN concepts',
    'Make short revision notes',],
  },
  career: {
    id: 'career',
    label: 'Career',
    description: 'Growth & Visibility',
    icon: Briefcase,
    color: 'rose',
    suggestions: ['Improve resume/portfolio',
    'Read engineering articles',],
  },
};

export const CATEGORY_ORDER = ['dsa', 'development', 'cs-core', 'career'];

export function createDefaultTasks() {
  const tasks = [];
  let counter = 1;

  CATEGORY_ORDER.forEach((categoryId) => {
    const category = TASK_CATEGORIES[categoryId];
    category.suggestions.forEach((title) => {
      tasks.push({
      id: `default-${counter++}`,
      title,
      category: categoryId,
      completed: false,
      isDefault: true,
      estimatedMinutes: 60,
      priority: categoryId === "dsa" ? "high" : "medium",
      xp: categoryId === "dsa" ? 50 : 30,
      createdAt: new Date().toISOString(),
      });
    });
  });

  return tasks;
}
