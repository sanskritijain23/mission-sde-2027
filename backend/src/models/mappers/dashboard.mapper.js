import { toISODate, computeCurrentDay, computeDaysRemaining } from '../../utils/dateMath.js';

/**
 * Maps DashboardRepository's raw Prisma rows into the exact shape the
 * frontend's fetchDashboardView() already expects (see mission-sde
 * frontend: src/services/dataService.js). Every field name and nesting
 * level below was taken directly from that function's implementation.
 *
 * Two deliberate, documented deviations from the original frontend model
 * (both flagged in BACKEND_ARCHITECTURE.md / the frontend's own
 * architecture report as things a real backend should fix):
 *
 *   1. `progressAreas[].icon` is now an icon *key* (string, e.g. "code2")
 *      instead of a React component reference — components can't be
 *      sent over JSON. The frontend needs a small icon-key -> component
 *      registry to render this; not part of this backend change.
 *   2. `user.currentDay` and `upcomingDeadlines[].daysRemaining` are now
 *      computed from real dates (`joinedDate`, `date`) instead of static
 *      numbers that never advanced — see utils/dateMath.js.
 */

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PROGRESS_AREA_ORDER = ['dsa', 'development', 'cs-core', 'projects', 'career'];
const CONTRIBUTION_GRID_DAYS = 364; // 52 weeks x 7 days, matches the frontend's original grid size

function mapUser(user, today) {
  return {
    id: user.id,
    name: user.name,
    avatar: user.avatarUrl,
    title: user.title,
    targetRole: user.targetRole,
    joinedDate: toISODate(user.joinedDate),
    currentDay: computeCurrentDay(user.joinedDate, today),
    level: user.level,
    xp: user.xp,
    xpToNextLevel: user.xpToNextLevel,
    streak: user.streakCurrent,
    longestStreak: user.streakLongest,
    overallProgress: user.overallProgress,
    targetCompany: user.targetCompany,
  };
}

function mapStats(stats) {
  if (!stats) return null;
  return {
    problemsSolved: stats.problemsSolvedCurrent,
    projectsBuilt: stats.projectsBuiltCurrent,
    hoursCoded: stats.hoursCodedCurrent,
    interviewsTaken: stats.interviewsTakenCurrent,
  };
}

function mapProgressAreas(rows) {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const ordered = PROGRESS_AREA_ORDER.filter((key) => byKey.has(key)).map((key) => byKey.get(key));
  const extras = rows.filter((row) => !PROGRESS_AREA_ORDER.includes(row.key));

  return [...ordered, ...extras].map((row) => ({
    id: row.key,
    title: row.title,
    subtitle: row.subtitle,
    progress: row.progressCurrent,
    icon: row.iconKey, // string icon key — see file header note
    color: row.color,
    stats: row.stats ?? {},
    recentActivity: row.recentActivity,
  }));
}

function mapDailyMissions(rows) {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    xp: row.xp,
    completed: row.completed,
    progress: row.progressCurrent,
  }));
}

function mapAchievements(rows) {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    icon: row.icon, // achievements always used a plain emoji string — no icon-key translation needed
    unlocked: row.unlocked,
    date: row.unlockedDate ? toISODate(row.unlockedDate) : null,
  }));
}

function mapWeeklyActivity(rows) {
  return rows.map((row) => ({
    day: DAY_NAMES[new Date(row.activityDate).getUTCDay()],
    dsa: row.dsaCount,
    dev: row.devCount,
    cs: row.csCount,
    hours: row.hours,
  }));
}

function mapSkills(rows) {
  return rows.map((row) => ({
    name: row.name,
    level: row.levelCurrent,
    category: row.category,
  }));
}

/**
 * Builds a full 364-day grid (oldest -> newest) regardless of how many
 * contribution entries actually exist, defaulting missing days to
 * intensity 0 — the frontend's ContributionGraph component expects a
 * complete grid, not a sparse list.
 */
function buildContributionGrid(entries, today) {
  const intensityByDate = new Map(entries.map((entry) => [toISODate(entry.entryDate), entry.intensity]));
  const grid = [];

  for (let offset = 0; offset < CONTRIBUTION_GRID_DAYS; offset += 1) {
    const daysAgo = CONTRIBUTION_GRID_DAYS - 1 - offset;
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - daysAgo);
    const iso = toISODate(date);

    grid.push({
      week: Math.floor(offset / 7),
      day: offset % 7,
      intensity: intensityByDate.get(iso) ?? 0,
      date: iso,
    });
  }

  return grid;
}

function mapCurrentFocus({ learning, building, milestones }) {
  return {
    learning: learning.map((row) => ({ title: row.title, topics: row.topics ?? [] })),
    building: building.map((row) => row.text),
    nextMilestones: milestones.map((row) => row.text),
  };
}

/**
 * Buckets journal entries into today/yesterday/next relative to `today`,
 * replacing the frontend's original static labels with real date
 * comparisons. Entries older than yesterday simply aren't part of this
 * dashboard widget (a future journal-history page could page through
 * them separately).
 */
function bucketJournalEntries(entries, today) {
  const todayIso = toISODate(today);
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayIso = toISODate(yesterday);

  const buckets = { today: [], yesterday: [], next: [] };

  for (const entry of entries) {
    const iso = toISODate(entry.entryDate);
    if (iso === todayIso) buckets.today.push(entry.text);
    else if (iso === yesterdayIso) buckets.yesterday.push(entry.text);
    else if (iso > todayIso) buckets.next.push(entry.text);
  }

  return buckets;
}

function mapDeadlines(rows, today) {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    type: row.type,
    date: toISODate(row.date),
    daysRemaining: computeDaysRemaining(row.date, today),
    priority: row.priority,
    linkedGoalId: row.linkedGoalId,
  }));
}

/**
 * @param {object} raw - the bundle of raw rows DashboardService assembles
 * @returns the exact shape fetchDashboardView() returns on the frontend
 */
export function toDashboardResponse({
  user,
  progressAreas,
  dailyMissions,
  achievements,
  weeklyActivity,
  skills,
  contributionEntries,
  currentFocus,
  journalEntries,
  deadlines,
  today,
}) {
  return {
    user: mapUser(user, today),
    stats: mapStats(user.stats),
    progressAreas: mapProgressAreas(progressAreas),
    dailyMissions: mapDailyMissions(dailyMissions),
    achievements: mapAchievements(achievements),
    weeklyActivity: mapWeeklyActivity(weeklyActivity),
    contributionData: buildContributionGrid(contributionEntries, today),
    skills: mapSkills(skills),
    currentFocus: mapCurrentFocus(currentFocus),
    engineeringJournal: bucketJournalEntries(journalEntries, today),
    upcomingDeadlines: mapDeadlines(deadlines, today),
  };
}
