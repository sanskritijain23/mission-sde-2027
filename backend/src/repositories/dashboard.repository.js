import { prisma } from '../config/database.js';

/**
 * DashboardRepository — every Prisma query the dashboard needs, and
 * nothing else. Each method returns raw rows exactly as Prisma gives
 * them; all reshaping into the frontend's expected response shape
 * happens in models/mappers/dashboard.mapper.js, not here.
 *
 * Every query is scoped by `userId` — this is what enforces per-user
 * data isolation at the data-access layer, not just at the route layer.
 */
class DashboardRepository {
  /** @param {string} userId */
  async findUserWithStats(userId) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: { stats: true },
    });
  }

  /** @param {string} userId */
  async findProgressAreas(userId) {
    return prisma.progressArea.findMany({ where: { userId } });
  }

  /**
   * @param {string} userId
   * @param {Date} missionDate - normalized to midnight (matches the
   *   @db.Date column, which only stores the date part)
   */
  async findMissionsForDate(userId, missionDate) {
    return prisma.dailyMission.findMany({ where: { userId, missionDate } });
  }

  /** @param {string} userId */
  async findAchievements(userId) {
    return prisma.achievement.findMany({ where: { userId } });
  }

  /**
   * @param {string} userId
   * @param {Date} since - inclusive lower bound
   */
  async findWeeklyActivity(userId, since) {
    return prisma.weeklyActivity.findMany({
      where: { userId, activityDate: { gte: since } },
      orderBy: { activityDate: 'asc' },
    });
  }

  /** @param {string} userId */
  async findSkills(userId) {
    return prisma.skill.findMany({ where: { userId } });
  }

  /**
   * @param {string} userId
   * @param {Date} since - inclusive lower bound
   * @param {Date} until - inclusive upper bound
   */
  async findContributionEntries(userId, since, until) {
    return prisma.contributionEntry.findMany({
      where: { userId, entryDate: { gte: since, lte: until } },
    });
  }

  /** @param {string} userId */
  async findCurrentFocus(userId) {
    const [learning, building, milestones] = await Promise.all([
      prisma.currentFocusLearning.findMany({ where: { userId } }),
      prisma.currentFocusBuilding.findMany({ where: { userId } }),
      prisma.currentFocusMilestone.findMany({ where: { userId } }),
    ]);
    return { learning, building, milestones };
  }

  /**
   * @param {string} userId
   * @param {Date} since - inclusive lower bound (dashboard only needs a
   *   short recent window: yesterday through any future-dated "next" entries)
   */
  async findJournalEntries(userId, since) {
    return prisma.journalEntry.findMany({
      where: { userId, entryDate: { gte: since } },
      orderBy: { entryDate: 'desc' },
    });
  }

  /**
   * @param {string} userId
   * @param {Date} from - inclusive lower bound (today)
   * @param {number} [limit]
   */
  async findUpcomingDeadlines(userId, from, limit = 10) {
    return prisma.deadline.findMany({
      where: { userId, date: { gte: from } },
      orderBy: { date: 'asc' },
      take: limit,
    });
  }
}

export const dashboardRepository = new DashboardRepository();
