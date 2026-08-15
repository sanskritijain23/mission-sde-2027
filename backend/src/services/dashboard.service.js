import { dashboardRepository } from '../repositories/dashboard.repository.js';
import { toDashboardResponse } from '../models/mappers/dashboard.mapper.js';
import { startOfDay } from '../utils/dateMath.js';
import { ApiError } from '../utils/ApiError.js';

const WEEKLY_ACTIVITY_WINDOW_DAYS = 7;
const CONTRIBUTION_GRID_DAYS = 364;
const JOURNAL_WINDOW_DAYS = 1; // dashboard only needs yesterday onward (today/next included by date comparison)

function daysAgo(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

/**
 * DashboardService — the first real (non-stub) domain in this backend.
 *
 * getView() is the direct real-world counterpart to the frontend's
 * fetchDashboardView(): one composed call that gathers everything the
 * Dashboard page needs in parallel, then hands it to the mapper for
 * reshaping. Every repository call below is scoped to `userId`, so a
 * user can only ever see their own dashboard.
 */
class DashboardService {
  /** @param {string} userId */
  async getView(userId) {
    const today = startOfDay(new Date());
    const weeklyActivitySince = daysAgo(today, WEEKLY_ACTIVITY_WINDOW_DAYS - 1);
    const contributionSince = daysAgo(today, CONTRIBUTION_GRID_DAYS - 1);
    const journalSince = daysAgo(today, JOURNAL_WINDOW_DAYS);

    const [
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
    ] = await Promise.all([
      dashboardRepository.findUserWithStats(userId),
      dashboardRepository.findProgressAreas(userId),
      dashboardRepository.findMissionsForDate(userId, today),
      dashboardRepository.findAchievements(userId),
      dashboardRepository.findWeeklyActivity(userId, weeklyActivitySince),
      dashboardRepository.findSkills(userId),
      dashboardRepository.findContributionEntries(userId, contributionSince, today),
      dashboardRepository.findCurrentFocus(userId),
      dashboardRepository.findJournalEntries(userId, journalSince),
      dashboardRepository.findUpcomingDeadlines(userId, today),
    ]);

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    return toDashboardResponse({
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
    });
  }
}

export const dashboardService = new DashboardService();
