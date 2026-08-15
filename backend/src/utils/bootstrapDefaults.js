const PROGRESS_AREAS = [
  { key: 'dsa', title: 'DSA', subtitle: 'Data Structures & Algorithms', iconKey: 'code2', color: 'emerald' },
  { key: 'development', title: 'Development', subtitle: 'Full-Stack & Tools', iconKey: 'terminal', color: 'cyan' },
  { key: 'cs-core', title: 'CS Core', subtitle: 'Computer Science Fundamentals', iconKey: 'cpu', color: 'violet' },
  { key: 'projects', title: 'Projects', subtitle: 'Portfolio & Side Projects', iconKey: 'folder-kanban', color: 'amber' },
  { key: 'career', title: 'Career', subtitle: 'Resume & Interview Prep', iconKey: 'briefcase', color: 'rose' },
];

const DSA_TOPICS = [
  { name: 'Arrays & Hashing', focus: 'Hash maps, prefix sums, and frequency counting' },
  { name: 'Two Pointers', focus: 'Opposite-direction and sliding-window patterns' },
  { name: 'Sliding Window', focus: 'Fixed and variable window problems' },
  { name: 'Binary Search', focus: 'Classic search and search-on-answer' },
  { name: 'Linked List', focus: 'Pointer manipulation and cycle detection' },
  { name: 'Stack', focus: 'Monotonic stack and expression patterns' },
  { name: 'Queue & Deque', focus: 'BFS and window maximum patterns' },
  { name: 'Binary Tree', focus: 'DFS, BFS, traversals, and paths' },
  { name: 'Graphs', focus: 'BFS, DFS, topological sort, and union find' },
  { name: 'Dynamic Programming', focus: '1D DP, 2D DP, and knapsack patterns' },
  { name: 'Greedy', focus: 'Intervals and locally optimal choices' },
  { name: 'Backtracking', focus: 'Subsets, permutations, and search trees' },
  { name: 'Heap / Priority Queue', focus: 'Top K, streams, and merging' },
  { name: 'Bit Manipulation', focus: 'XOR, masks, and bit tricks' },
];

const DSA_TARGETS = [
  { title: 'Build DSA consistency', progressTarget: 7, priority: 'high' },
  { title: 'Finish core pattern foundations', progressTarget: 100, priority: 'medium' },
  { title: 'Log first 25 solved problems', progressTarget: 25, priority: 'medium' },
];

const CS_CORE_SUBJECTS = [
  {
    name: 'Operating Systems',
    icon: 'cpu',
    topics: ['Process Management', 'Threads & Concurrency', 'Memory Management', 'Process Scheduling', 'Deadlocks', 'Virtual Memory', 'File Systems'],
  },
  {
    name: 'DBMS',
    icon: 'database',
    topics: ['ER Modeling', 'Normalization', 'SQL Joins & Queries', 'Transactions & ACID', 'Indexing', 'Concurrency Control', 'Query Optimization'],
  },
  {
    name: 'Computer Networks',
    icon: 'network',
    topics: ['OSI & TCP/IP Models', 'Addressing & Subnetting', 'HTTP & DNS', 'TCP vs UDP', 'Routing Algorithms', 'Congestion Control', 'Network Security Basics'],
  },
  {
    name: 'OOP',
    icon: 'boxes',
    topics: ['Classes & Objects', 'Encapsulation & Abstraction', 'Inheritance', 'Polymorphism', 'SOLID Principles', 'Design Patterns'],
  },
];

const DEV_ROADMAP_ITEMS = [
  ['frontend', 'HTML & CSS'],
  ['frontend', 'JavaScript (ES6+)'],
  ['frontend', 'React'],
  ['frontend', 'TypeScript'],
  ['frontend', 'Next.js'],
  ['backend', 'Node.js'],
  ['backend', 'Express'],
  ['backend', 'PostgreSQL'],
  ['backend', 'Prisma'],
  ['backend', 'System Design'],
  ['tools', 'Git & GitHub'],
  ['tools', 'Docker'],
  ['tools', 'CI/CD'],
];

const INTERVIEW_PREP_AREAS = [
  {
    name: 'DSA / Coding',
    icon: 'code2',
    topics: ['Arrays & Strings', 'Trees & Graphs', 'Dynamic Programming', 'Backtracking'],
  },
  {
    name: 'CS Core',
    icon: 'cpu',
    topics: ['Operating Systems', 'DBMS', 'Computer Networks'],
  },
  {
    name: 'System Design',
    icon: 'network',
    topics: ['Scalability Basics', 'Caching Strategies', 'Load Balancing'],
  },
  {
    name: 'Behavioral / HR',
    icon: 'users',
    topics: ['STAR Method Stories', 'Company Research', 'Conflict Resolution Examples'],
  },
];

const INTERVIEW_CHECKLIST = [
  'Create a resume draft',
  'Prepare STAR-format behavioral stories',
  'Schedule a first mock interview',
  'Make a company research checklist',
  'Review DSA revision topics before interviews',
];

const RESUME_SECTIONS = ['Summary', 'Experience', 'Projects', 'Education', 'Skills', 'Certifications'];

export function buildUserStatsDefaults(userId) {
  return {
    userId,
    problemsSolvedCurrent: 0,
    problemsSolvedTarget: 500,
    projectsBuiltCurrent: 0,
    projectsBuiltTarget: 10,
    hoursCodedCurrent: 0,
    hoursCodedTarget: 1000,
    interviewsTakenCurrent: 0,
    interviewsTakenTarget: 20,
  };
}

export function buildProgressAreaDefaults(userId) {
  return PROGRESS_AREAS.map((area) => ({
    ...area,
    userId,
    progressCurrent: 0,
    progressTarget: 100,
    stats: {},
    recentActivity: null,
  }));
}

export function buildDsaOverviewDefaults(userId) {
  return {
    userId,
    problemsSolvedTarget: 500,
    currentGoalTarget: 25,
    streakCurrent: 0,
  };
}

export function buildDsaTopicDefaults(userId) {
  return DSA_TOPICS.map((topic) => ({
    ...topic,
    userId,
    progressCurrent: 0,
    progressTarget: 100,
    levelLabel: 'Beginner',
  }));
}

export function buildDsaTargetDefaults(userId) {
  return DSA_TARGETS.map((target) => ({
    ...target,
    userId,
    progressCurrent: 0,
  }));
}

export function buildCsCoreSubjectDefaults(userId) {
  return CS_CORE_SUBJECTS.map(({ topics, ...subject }) => ({
    ...subject,
    userId,
    progressCurrent: 0,
    progressTarget: 100,
    topics: topics.map((name) => ({ name, status: 'Planned' })),
  }));
}

export function buildDevRoadmapItemDefaults(userId) {
  return DEV_ROADMAP_ITEMS.map(([section, name]) => ({
    userId,
    section,
    name,
    progressCurrent: 0,
    progressTarget: 100,
    status: 'Planned',
  }));
}

export function buildInterviewPrepAreaDefaults(userId) {
  return INTERVIEW_PREP_AREAS.map(({ topics, ...area }) => ({
    ...area,
    userId,
    progressCurrent: 0,
    progressTarget: 100,
    topics: topics.map((name) => ({ name, status: 'Planned' })),
  }));
}

export function buildInterviewChecklistDefaults(userId) {
  return INTERVIEW_CHECKLIST.map((task) => ({
    userId,
    task,
    completed: false,
  }));
}

export function buildResumeProfileDefaults(user) {
  return {
    userId: user.id,
    fullName: user.name,
    headline: null,
    email: user.email,
    phone: null,
    location: null,
    linkedinUrl: null,
    githubUrl: null,
    portfolioUrl: null,
    summary: null,
  };
}

export function buildResumeScoreDefaults(userId) {
  return {
    userId,
    overall: 0,
    ats: 0,
    impact: 0,
    completeness: 0,
  };
}

export function buildResumeSectionDefaults(userId) {
  return RESUME_SECTIONS.map((name, order) => ({
    userId,
    name,
    status: 'Pending',
    score: 0,
    order,
  }));
}
