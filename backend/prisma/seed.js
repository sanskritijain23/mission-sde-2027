import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@missionsde.dev';
const DEMO_PASSWORD = 'DemoPassword123!'; // dev/demo only — never a real credential

function daysAgo(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

function daysFromNow(n) {
  return daysAgo(-n);
}

/**
 * Seeds one realistic demo user and every table the Dashboard endpoint
 * reads from. Values mirror the same demo persona ("Sanskriti") the
 * frontend's src/models/*.model.js files originally hardcoded, so the
 * real API returns numbers that match what the frontend used to show
 * before it was wired to a real backend.
 *
 * Other domains' tables (Development Roadmap, etc.) are not seeded yet.
 * Seeding those is part of implementing each of those domains in turn.
 *
 * Run with: npm run prisma:seed
 */
async function main() {
  const taskCategories = [
    {
      id: 'dsa', label: 'DSA', description: 'Data Structures & Algorithms', iconKey: 'code2', color: 'emerald', sortOrder: 1,
      suggestions: ['Solve 2 LeetCode problems', 'Revise previous DSA notes', 'Practice one DSA pattern'],
    },
    {
      id: 'development', label: 'Development', description: 'Coding & Project Building', iconKey: 'terminal', color: 'cyan', sortOrder: 2,
      suggestions: ['Build Mission SDE 2027 feature', 'Improve React component'],
    },
    {
      id: 'cs-core', label: 'CS Core', description: 'Computer Science Fundamentals', iconKey: 'cpu', color: 'violet', sortOrder: 3,
      suggestions: ['Revise OS/DBMS/CN concepts', 'Make short revision notes'],
    },
    {
      id: 'career', label: 'Career', description: 'Growth & Visibility', iconKey: 'briefcase', color: 'rose', sortOrder: 4,
      suggestions: ['Improve resume/portfolio', 'Read engineering articles'],
    },
  ];
  for (const category of taskCategories) {
    await prisma.taskCategory.upsert({
      where: { id: category.id },
      update: category,
      create: category,
    });
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      email: DEMO_EMAIL,
      passwordHash,
      name: 'Sanskriti',
      title: 'Aspiring Software Engineer',
      targetRole: 'SDE 2027',
      targetCompany: 'Product Based Companies',
      joinedDate: daysAgo(127),
      level: 14,
      xp: 8420,
      xpToNextLevel: 10000,
      streakCurrent: 23,
      streakLongest: 31,
      overallProgress: 42,
      stats: {
        create: {
          problemsSolvedCurrent: 213,
          problemsSolvedTarget: 500,
          projectsBuiltCurrent: 3,
          projectsBuiltTarget: 10,
          hoursCodedCurrent: 312,
          interviewsTakenCurrent: 8,
          interviewsTakenTarget: 20,
        },
      },
    },
  });

  await prisma.progressArea.createMany({
    data: [
      { userId: user.id, key: 'dsa', title: 'DSA', subtitle: 'Data Structures & Algorithms', progressCurrent: 58, iconKey: 'code2', color: 'emerald', stats: { solved: 213, target: 500, streak: 102 }, recentActivity: 'Solved 3 problems today' },
      { userId: user.id, key: 'development', title: 'Development', subtitle: 'Full-Stack & Tools', progressCurrent: 45, iconKey: 'terminal', color: 'cyan', stats: { modules: 18, target: 40, streak: 8 }, recentActivity: 'Completed React Hooks module' },
      { userId: user.id, key: 'cs-core', title: 'CS Core', subtitle: 'Computer Science Fundamentals', progressCurrent: 32, iconKey: 'cpu', color: 'violet', stats: { topics: 12, target: 36, streak: 5 }, recentActivity: 'Studied OS: Process Scheduling' },
      { userId: user.id, key: 'projects', title: 'Projects', subtitle: 'Portfolio & Side Projects', progressCurrent: 40, iconKey: 'folder-kanban', color: 'amber', stats: { completed: 3, target: 10, streak: 0 }, recentActivity: 'Mission SDE in progress' },
      { userId: user.id, key: 'career', title: 'Career', subtitle: 'Resume & Interview Prep', progressCurrent: 35, iconKey: 'briefcase', color: 'rose', stats: { mockInterviews: 8, target: 20, streak: 3 }, recentActivity: 'Updated resume section' },
    ],
    skipDuplicates: true,
  });

  await prisma.dailyMission.createMany({
    data: [
      { userId: user.id, title: 'Solve 2 Medium Problems', category: 'dsa', xp: 50, completed: true, progressCurrent: 100, priority: 'high', estimatedMinutes: 60, missionDate: daysAgo(0), isDefault: true },
      { userId: user.id, title: 'Complete React Module', category: 'development', xp: 40, completed: false, progressCurrent: 0, priority: 'medium', estimatedMinutes: 60, missionDate: daysAgo(0), isDefault: true },
      { userId: user.id, title: 'Study OS: Memory Management', category: 'cs-core', xp: 30, completed: false, progressCurrent: 0, priority: 'medium', estimatedMinutes: 60, missionDate: daysAgo(0), isDefault: true },
      { userId: user.id, title: 'Push code to GitHub', category: 'development', xp: 25, completed: true, progressCurrent: 100, priority: 'medium', estimatedMinutes: 60, missionDate: daysAgo(0), isDefault: true },
      { userId: user.id, title: 'Revise Previous DSA Problems', category: 'dsa', xp: 25, completed: false, progressCurrent: 0, priority: 'high', estimatedMinutes: 60, missionDate: daysAgo(0), isDefault: true },
    ],
  });

  await prisma.achievement.createMany({
    data: [
      { userId: user.id, title: 'Week Warrior', description: '7-day streak achieved', icon: '🔥', unlocked: true, unlockedDate: daysAgo(132) },
      { userId: user.id, title: 'Century Club', description: '200+ problems solved', icon: '💯', unlocked: true, unlockedDate: daysAgo(35) },
      { userId: user.id, title: 'Night Owl', description: 'Code after midnight 5 times', icon: '🦉', unlocked: true, unlockedDate: daysAgo(196) },
      { userId: user.id, title: 'Graph Master', description: 'Complete all graph topics', icon: '🕸️', unlocked: false, unlockedDate: null },
    ],
  });

  const weekPattern = [
    { offset: 6, dsa: 3, dev: 2, cs: 1, hours: 2.5 },
    { offset: 5, dsa: 2, dev: 3, cs: 0, hours: 3 },
    { offset: 4, dsa: 4, dev: 1, cs: 2, hours: 4 },
    { offset: 3, dsa: 1, dev: 2, cs: 1, hours: 2 },
    { offset: 2, dsa: 3, dev: 4, cs: 0, hours: 3.5 },
    { offset: 1, dsa: 5, dev: 2, cs: 3, hours: 5 },
    { offset: 0, dsa: 2, dev: 1, cs: 1, hours: 2 },
  ];
  await prisma.weeklyActivity.createMany({
    data: weekPattern.map(({ offset, dsa, dev, cs, hours }) => ({
      userId: user.id,
      activityDate: daysAgo(offset),
      dsaCount: dsa,
      devCount: dev,
      csCount: cs,
      hours,
    })),
    skipDuplicates: true,
  });

  await prisma.skill.createMany({
    data: [
      { userId: user.id, name: 'Arrays & Hashing', category: 'DSA', levelCurrent: 85 },
      { userId: user.id, name: 'Two Pointers', category: 'DSA', levelCurrent: 70 },
      { userId: user.id, name: 'React', category: 'Dev', levelCurrent: 65 },
      { userId: user.id, name: 'Node.js', category: 'Dev', levelCurrent: 55 },
      { userId: user.id, name: 'Operating Systems', category: 'CS', levelCurrent: 40 },
      { userId: user.id, name: 'DBMS', category: 'CS', levelCurrent: 35 },
      { userId: user.id, name: 'Git & GitHub', category: 'Dev', levelCurrent: 70 },
    ],
  });

  // A light, realistic contribution history rather than 364 days of dense
  // data — the mapper fills in every day the demo user *didn't* log
  // activity with intensity 0, so a sparse seed here is intentional.
  const contributionSeed = Array.from({ length: 30 }, (_, i) => {
    const seed = (i * 7) % 10;
    const intensity = seed > 7 ? 4 : seed > 5 ? 3 : seed > 3 ? 2 : seed > 1 ? 1 : 0;
    return { userId: user.id, entryDate: daysAgo(i), intensity };
  }).filter((entry) => entry.intensity > 0);
  await prisma.contributionEntry.createMany({ data: contributionSeed, skipDuplicates: true });

  await prisma.currentFocusLearning.createMany({
    data: [
      { userId: user.id, title: 'DSA', topics: ['Graph Algorithms', 'Dynamic Programming', 'Problem Solving Practice'] },
      { userId: user.id, title: 'Core CS', topics: ['DBMS', 'Operating System'] },
      { userId: user.id, title: 'Development', topics: ['React', 'Project Building', 'Frontend Engineering'] },
    ],
  });
  await prisma.currentFocusBuilding.create({
    data: { userId: user.id, text: 'Mission SDE 2027 Dashboard' },
  });
  await prisma.currentFocusMilestone.createMany({
    data: [
      { userId: user.id, text: 'Reach 250 LeetCode Problems' },
      { userId: user.id, text: 'Complete Strong CS Fundamentals' },
      { userId: user.id, text: 'Prepare for SDE Internship' },
    ],
  });

  await prisma.journalEntry.createMany({
    data: [
      { userId: user.id, entryDate: daysAgo(0), text: 'Practiced Graph Algorithms' },
      { userId: user.id, entryDate: daysAgo(0), text: 'Worked on React components' },
      { userId: user.id, entryDate: daysAgo(0), text: 'Improved Mission SDE 2027 Dashboard' },
      { userId: user.id, entryDate: daysAgo(1), text: 'Solved DSA problems' },
      { userId: user.id, entryDate: daysAgo(1), text: 'Revised DBMS concepts' },
      { userId: user.id, entryDate: daysFromNow(1), text: 'Revise Operating System concepts' },
      { userId: user.id, entryDate: daysFromNow(1), text: 'Continue Graph practice' },
      { userId: user.id, entryDate: daysFromNow(1), text: 'Polish project features' },
    ],
  });

  await prisma.deadline.createMany({
    data: [
      { userId: user.id, title: 'Complete Mission SDE 2027 Dashboard', date: daysFromNow(7), category: 'Project', type: 'goal', priority: 'high' },
      { userId: user.id, title: 'Complete Graphs in DSA', date: daysFromNow(12), category: 'DSA', type: 'goal', priority: 'high' },
      { userId: user.id, title: 'Revise DBMS + Operating System', date: daysFromNow(28), category: 'Core CS', type: 'exam', priority: 'medium' },
      { userId: user.id, title: 'Complete React Project Polish', date: daysFromNow(17), category: 'Development', type: 'goal', priority: 'medium' },
      { userId: user.id, title: 'Reach 250 LeetCode Problems', date: daysFromNow(54), category: 'DSA', type: 'goal', priority: 'high' },
    ],
  });

  // ---------------------------------------------------------------------
  // Project Lab
  // ---------------------------------------------------------------------

  const projectSeeds = [
    {
      title: 'Mission SDE 2027 Dashboard',
      description: 'Personal growth OS tracking DSA, dev, CS core, and career prep.',
      status: 'In Progress',
      progressCurrent: 65,
      progressTarget: 100,
      tech: ['React', 'Node.js', 'PostgreSQL', 'Prisma'],
      githubUrl: 'https://github.com/demo/mission-sde',
      liveUrl: null,
      isFeatured: true,
      version: 'v0.3.0',
      currentSprint: 'Wiring Project Lab to the real backend',
      nextMilestone: 'Ship Resume Center API',
    },
    {
      title: 'LeetCode Pattern Tracker',
      description: 'Chrome extension that tags solved problems by underlying pattern.',
      status: 'Building',
      progressCurrent: 30,
      progressTarget: 100,
      tech: ['TypeScript', 'Chrome Extension API'],
      githubUrl: 'https://github.com/demo/pattern-tracker',
      liveUrl: null,
      isFeatured: false,
      version: null,
      currentSprint: 'Storage sync',
      nextMilestone: 'Publish to Chrome Web Store',
    },
    {
      title: 'Portfolio Site',
      description: 'Personal portfolio and blog.',
      status: 'Completed',
      progressCurrent: 100,
      progressTarget: 100,
      tech: ['Next.js', 'Tailwind CSS'],
      githubUrl: 'https://github.com/demo/portfolio',
      liveUrl: 'https://demo.dev',
      isFeatured: false,
      version: 'v1.0.0',
      currentSprint: null,
      nextMilestone: null,
    },
  ];

  for (const { tech, ...projectData } of projectSeeds) {
    const technologies = await Promise.all(
      tech.map((name) => prisma.technology.upsert({ where: { name }, update: {}, create: { name } }))
    );

    const project = await prisma.project.upsert({
      where: { userId_title: { userId: user.id, title: projectData.title } },
      update: {},
      create: { ...projectData, userId: user.id },
    });

    await prisma.projectTechnology.createMany({
      data: technologies.map((t, index) => ({ projectId: project.id, technologyId: t.id, order: index })),
      skipDuplicates: true,
    });
  }

  await prisma.learningStackItem.createMany({
    data: [
      { userId: user.id, name: 'GraphQL', order: 0 },
      { userId: user.id, name: 'Docker', order: 1 },
      { userId: user.id, name: 'Rust', order: 2 },
    ],
    skipDuplicates: true,
  });

  // ---------------------------------------------------------------------
  // DSA Journey
  // ---------------------------------------------------------------------

  await prisma.dsaOverview.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      problemsSolvedTarget: 500, // ultimate goal
      currentGoalTarget: 250, // near-term goal
      streakCurrent: 12,
    },
  });

  const topicSeeds = [
    { name: 'Arrays & Hashing', progressCurrent: 82, progressTarget: 100, levelLabel: 'Expert', focus: null },
    { name: 'Two Pointers', progressCurrent: 70, progressTarget: 100, levelLabel: 'Strong', focus: null },
    { name: 'Dynamic Programming', progressCurrent: 38, progressTarget: 100, levelLabel: 'Intermediate', focus: 'Knapsack variants' },
    { name: 'Graphs', progressCurrent: 25, progressTarget: 100, levelLabel: 'Beginner', focus: 'BFS/DFS fundamentals' },
  ];

  const topics = {};
  for (const topicSeed of topicSeeds) {
    topics[topicSeed.name] = await prisma.dsaTopic.upsert({
      where: { userId_name: { userId: user.id, name: topicSeed.name } },
      update: {},
      create: { ...topicSeed, userId: user.id },
    });
  }

  const problemSeeds = [
    { title: 'Two Sum', difficulty: 'Easy', topic: 'Arrays & Hashing', status: 'Solved', daysAgo: 0 },
    { title: 'Group Anagrams', difficulty: 'Medium', topic: 'Arrays & Hashing', status: 'Solved', daysAgo: 1 },
    { title: 'Container With Most Water', difficulty: 'Medium', topic: 'Two Pointers', status: 'Solved', daysAgo: 2 },
    { title: 'Trapping Rain Water', difficulty: 'Hard', topic: 'Two Pointers', status: 'Solved', daysAgo: 3 },
    { title: 'Climbing Stairs', difficulty: 'Easy', topic: 'Dynamic Programming', status: 'Solved', daysAgo: 4 },
    { title: 'Coin Change', difficulty: 'Medium', topic: 'Dynamic Programming', status: 'Revision', daysAgo: 5 },
    { title: 'Number of Islands', difficulty: 'Medium', topic: 'Graphs', status: 'Solved', daysAgo: 6 },
    { title: 'Course Schedule', difficulty: 'Hard', topic: 'Graphs', status: 'Revision', daysAgo: 7 },
  ];

  await prisma.dsaProblem.createMany({
    data: problemSeeds.map(({ topic, daysAgo: solvedDaysAgo, ...rest }) => ({
      ...rest,
      userId: user.id,
      topicId: topics[topic].id,
      solvedDate: daysAgo(solvedDaysAgo),
    })),
  });

  await prisma.dsaTarget.createMany({
    data: [
      { userId: user.id, title: 'Finish Dynamic Programming set', progressCurrent: 38, progressTarget: 100, priority: 'high' },
      { userId: user.id, title: 'Solve 20 Graph problems', progressCurrent: 25, progressTarget: 100, priority: 'medium' },
      { userId: user.id, title: 'Weekly contest streak: 4 weeks', progressCurrent: 2, progressTarget: 4, priority: 'low' },
    ],
  });

  // ---------------------------------------------------------------------
  // CS Core Academy
  // ---------------------------------------------------------------------

  const csCoreSubjectSeeds = [
    {
      name: 'Operating Systems',
      icon: 'cpu',
      progressCurrent: 38,
      progressTarget: 100,
      topics: [
        { name: 'Process Management', status: 'Completed' },
        { name: 'Threads & Concurrency', status: 'Completed' },
        { name: 'Memory Management', status: 'Completed' },
        { name: 'Process Scheduling', status: 'Learning' },
        { name: 'Deadlocks', status: 'Learning' },
        { name: 'Virtual Memory', status: 'Planned' },
        { name: 'File Systems', status: 'Planned' },
        { name: 'I/O Systems', status: 'Planned' },
        { name: 'Synchronization Primitives', status: 'Planned' },
      ],
    },
    {
      name: 'DBMS',
      icon: 'database',
      progressCurrent: 52,
      progressTarget: 100,
      topics: [
        { name: 'ER Modeling', status: 'Completed' },
        { name: 'Normalization', status: 'Completed' },
        { name: 'SQL Joins & Queries', status: 'Completed' },
        { name: 'Transactions & ACID', status: 'Completed' },
        { name: 'Indexing', status: 'Learning' },
        { name: 'Concurrency Control', status: 'Learning' },
        { name: 'Query Optimization', status: 'Planned' },
        { name: 'NoSQL Fundamentals', status: 'Planned' },
        { name: 'Database Sharding', status: 'Planned' },
      ],
    },
    {
      name: 'Computer Networks',
      icon: 'network',
      progressCurrent: 31,
      progressTarget: 100,
      topics: [
        { name: 'OSI & TCP/IP Models', status: 'Completed' },
        { name: 'Addressing & Subnetting', status: 'Completed' },
        { name: 'HTTP & DNS', status: 'Completed' },
        { name: 'TCP vs UDP', status: 'Learning' },
        { name: 'Routing Algorithms', status: 'Planned' },
        { name: 'Congestion Control', status: 'Planned' },
        { name: 'Network Security Basics', status: 'Planned' },
        { name: 'Load Balancing', status: 'Planned' },
        { name: 'CDNs', status: 'Planned' },
      ],
    },
    {
      name: 'OOP',
      icon: 'boxes',
      progressCurrent: 24,
      progressTarget: 100,
      topics: [
        { name: 'Classes & Objects', status: 'Completed' },
        { name: 'Encapsulation & Abstraction', status: 'Completed' },
        { name: 'Inheritance', status: 'Learning' },
        { name: 'Polymorphism', status: 'Learning' },
        { name: 'SOLID Principles', status: 'Learning' },
        { name: 'Design Patterns', status: 'Planned' },
        { name: 'Composition vs Inheritance', status: 'Planned' },
        { name: 'Interfaces & Abstract Classes', status: 'Planned' },
        { name: 'UML Basics', status: 'Planned' },
      ],
    },
  ];

  for (const { topics, ...subjectData } of csCoreSubjectSeeds) {
    const subject = await prisma.csCoreSubject.upsert({
      where: { userId_name: { userId: user.id, name: subjectData.name } },
      update: {},
      create: { ...subjectData, userId: user.id },
    });

    for (const topicData of topics) {
      await prisma.csCoreTopic.upsert({
        where: { subjectId_name: { subjectId: subject.id, name: topicData.name } },
        update: {},
        create: { ...topicData, subjectId: subject.id },
      });
    }
  }

  await prisma.csCoreGoal.createMany({
    data: [
      { userId: user.id, text: 'Finish OS: Deadlocks & Virtual Memory by end of month' },
      { userId: user.id, text: 'Get comfortable with DBMS indexing and query optimization' },
      { userId: user.id, text: 'Work through OOP design patterns one per week' },
    ],
  });

  // ---------------------------------------------------------------------
  // Development Roadmap
  // ---------------------------------------------------------------------

  const devRoadmapItemSeeds = [
    { section: 'frontend', name: 'HTML & CSS', progressCurrent: 100, progressTarget: 100, status: 'Completed' },
    { section: 'frontend', name: 'JavaScript (ES6+)', progressCurrent: 100, progressTarget: 100, status: 'Completed' },
    { section: 'frontend', name: 'React', progressCurrent: 80, progressTarget: 100, status: 'Learning' },
    { section: 'frontend', name: 'TypeScript', progressCurrent: 45, progressTarget: 100, status: 'Learning' },
    { section: 'frontend', name: 'Next.js', progressCurrent: 0, progressTarget: 100, status: 'Planned' },
    { section: 'backend', name: 'Node.js', progressCurrent: 85, progressTarget: 100, status: 'Completed' },
    { section: 'backend', name: 'Express', progressCurrent: 80, progressTarget: 100, status: 'Learning' },
    { section: 'backend', name: 'PostgreSQL', progressCurrent: 60, progressTarget: 100, status: 'Learning' },
    { section: 'backend', name: 'Prisma', progressCurrent: 55, progressTarget: 100, status: 'Learning' },
    { section: 'backend', name: 'System Design', progressCurrent: 20, progressTarget: 100, status: 'Planned' },
    { section: 'tools', name: 'Git & GitHub', progressCurrent: 90, progressTarget: 100, status: null },
    { section: 'tools', name: 'Docker', progressCurrent: 40, progressTarget: 100, status: null },
    { section: 'tools', name: 'CI/CD', progressCurrent: 25, progressTarget: 100, status: null },
  ];

  for (const itemData of devRoadmapItemSeeds) {
    await prisma.devRoadmapItem.upsert({
      where: { userId_section_name: { userId: user.id, section: itemData.section, name: itemData.name } },
      update: {},
      create: { ...itemData, userId: user.id },
    });
  }

  const devRoadmapProjectSeeds = [
    { name: 'Mission SDE Platform', stack: 'React, Node.js, PostgreSQL', status: 'In Progress' },
    { name: 'Personal Portfolio', stack: 'Next.js, Tailwind CSS', status: 'Completed' },
    { name: 'Realtime Chat App', stack: 'React, Express, Socket.IO', status: 'Completed' },
  ];
  for (const projectData of devRoadmapProjectSeeds) {
    await prisma.devRoadmapProject.upsert({
      where: { userId_name: { userId: user.id, name: projectData.name } },
      update: {},
      create: { ...projectData, userId: user.id },
    });
  }

  await prisma.devRoadmapGoal.createMany({
    data: [
      { userId: user.id, text: 'Ship the Development Roadmap backend end-to-end' },
      { userId: user.id, text: 'Get comfortable with system design fundamentals' },
      { userId: user.id, text: 'Containerize every active project with Docker' },
    ],
  });

  // ---------------------------------------------------------------------
  // Resume Center
  // ---------------------------------------------------------------------

  await prisma.resumeProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      fullName: 'Sanskriti Sharma',
      headline: 'Software Engineer — Backend & Systems',
      email: DEMO_EMAIL,
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      linkedinUrl: 'https://linkedin.com/in/demo',
      githubUrl: 'https://github.com/demo',
      portfolioUrl: 'https://demo.dev',
      summary:
        'Backend-leaning software engineer building full-stack products with React, Node.js, and PostgreSQL. Currently deepening DSA and systems design fundamentals ahead of SDE interviews.',
    },
  });

  await prisma.resumeScore.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, overall: 78, ats: 82, impact: 70, completeness: 85 },
  });

  const sectionSeeds = [
    { name: 'Summary', status: 'Complete', score: 90 },
    { name: 'Experience', status: 'Complete', score: 85 },
    { name: 'Projects', status: 'Needs Improvement', score: 65 },
    { name: 'Education', status: 'Complete', score: 100 },
    { name: 'Skills', status: 'Needs Improvement', score: 60 },
    { name: 'Certifications', status: 'Pending', score: 0 },
  ];

  for (const [index, sectionData] of sectionSeeds.entries()) {
    await prisma.resumeSection.upsert({
      where: { userId_name: { userId: user.id, name: sectionData.name } },
      update: {},
      create: { ...sectionData, userId: user.id, order: index },
    });
  }

  const skillSeeds = ['React', 'Node.js', 'PostgreSQL', 'Prisma', 'TypeScript', 'System Design'];
  for (const [index, skill] of skillSeeds.entries()) {
    await prisma.resumeSkill.upsert({
      where: { userId_skill: { userId: user.id, skill } },
      update: {},
      create: { userId: user.id, skill, order: index },
    });
  }

  await prisma.resumeImprovement.createMany({
    data: [
      { userId: user.id, text: 'Quantify project impact with concrete metrics (users, latency, % improvement).' },
      { userId: user.id, text: 'Add 2-3 more bullet points under recent experience covering system design work.' },
      { userId: user.id, text: 'Trim the skills section to the technologies most relevant to target roles.' },
    ],
  });

  const versionSeeds = [
    { name: 'SDE — Backend Focus', version: 'v1.2', status: 'Active' },
    { name: 'SDE — Full Stack', version: 'v1.0', status: 'Draft' },
    { name: 'Early Draft', version: 'v0.1', status: 'Archived' },
  ];
  for (const versionData of versionSeeds) {
    await prisma.resumeVersion.upsert({
      where: { userId_name: { userId: user.id, name: versionData.name } },
      update: {},
      create: { ...versionData, userId: user.id },
    });
  }

  // ---------------------------------------------------------------------
  // Interview Arena
  // ---------------------------------------------------------------------

  const interviewPrepAreaSeeds = [
    {
      name: 'DSA / Coding',
      icon: 'code2',
      progressCurrent: 58,
      progressTarget: 100,
      topics: [
        { name: 'Arrays & Strings', status: 'Completed' },
        { name: 'Trees & Graphs', status: 'Completed' },
        { name: 'Dynamic Programming', status: 'Learning' },
        { name: 'Backtracking', status: 'Planned' },
      ],
    },
    {
      name: 'CS Core',
      icon: 'cpu',
      progressCurrent: 32,
      progressTarget: 100,
      topics: [
        { name: 'Operating Systems', status: 'Learning' },
        { name: 'DBMS', status: 'Learning' },
        { name: 'Computer Networks', status: 'Planned' },
      ],
    },
    {
      name: 'System Design',
      icon: 'network',
      progressCurrent: 20,
      progressTarget: 100,
      topics: [
        { name: 'Scalability Basics', status: 'Learning' },
        { name: 'Caching Strategies', status: 'Planned' },
        { name: 'Load Balancing', status: 'Planned' },
      ],
    },
    {
      name: 'Behavioral / HR',
      icon: 'users',
      progressCurrent: 45,
      progressTarget: 100,
      topics: [
        { name: 'STAR Method Stories', status: 'Completed' },
        { name: 'Why This Company?', status: 'Learning' },
        { name: 'Conflict Resolution Examples', status: 'Planned' },
      ],
    },
  ];

  for (const { topics, ...areaData } of interviewPrepAreaSeeds) {
    const area = await prisma.interviewPrepArea.upsert({
      where: { userId_name: { userId: user.id, name: areaData.name } },
      update: {},
      create: { ...areaData, userId: user.id },
    });

    for (const topicData of topics) {
      await prisma.interviewPrepTopic.upsert({
        where: { areaId_name: { areaId: area.id, name: topicData.name } },
        update: {},
        create: { ...topicData, areaId: area.id },
      });
    }
  }

  const interviewCompanySeeds = [
    { name: 'Google', status: 'Target' },
    { name: 'Amazon', status: 'Applied' },
    { name: 'Microsoft', status: 'Interviewing' },
    { name: 'Flipkart', status: 'Target' },
  ];
  for (const companyData of interviewCompanySeeds) {
    await prisma.interviewCompany.upsert({
      where: { userId_name: { userId: user.id, name: companyData.name } },
      update: {},
      create: { ...companyData, userId: user.id },
    });
  }

  await prisma.interviewChecklistItem.createMany({
    data: [
      { userId: user.id, task: 'Update resume with latest project', completed: true },
      { userId: user.id, task: 'Research each target company', completed: true },
      { userId: user.id, task: 'Prepare 5 STAR-format behavioral stories', completed: false },
      { userId: user.id, task: 'Do a mock system design interview', completed: false },
      { userId: user.id, task: 'Review DSA revision list night before', completed: false },
    ],
  });

  console.log(`Seeded demo user: ${DEMO_EMAIL} (password: ${DEMO_PASSWORD}) — id ${user.id}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
