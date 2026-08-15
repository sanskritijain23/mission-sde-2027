import { analyticsRepository } from '../repositories/analytics.repository.js';
import { toAnalyticsResponse } from '../models/mappers/analytics.mapper.js';
import { startOfDay } from '../utils/dateMath.js';
import { ApiError } from '../utils/ApiError.js';

const WEEKLY_ACTIVITY_WINDOW_DAYS = 7;

function daysAgo(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

/**
 * AnalyticsService — all business logic for the composed analytics view
 * lives here.
 *
 * getView() gathers everything the Analytics page needs in parallel
 * (mirrors DashboardService.getView()'s pattern) and hands the raw bundle
 * to the mapper for reshaping. Analytics deliberately reuses the same
 * underlying tables the Dashboard and DSA Journey domains already read
 * (ProgressArea, WeeklyActivity, Skill, Achievement, DsaOverview/DsaProblem)
 * — there is no Analytics-specific storage to query here.
 */
class AnalyticsService {
  /** @param {string} userId */
  async getView(userId) {
    const today = startOfDay(new Date());
    const weeklyActivitySince = daysAgo(today, WEEKLY_ACTIVITY_WINDOW_DAYS - 1);

    const [
      user,
      dsaOverview,
      dsaTotalSolved,
      dsaDifficultyGroups,
      growthTracks,
      weeklyActivity,
      skills,
      achievements,
    ] = await Promise.all([
      analyticsRepository.findUserWithStats(userId),
      analyticsRepository.findDsaOverview(userId),
      analyticsRepository.countDsaSolved(userId),
      analyticsRepository.countDsaByDifficulty(userId),
      analyticsRepository.findGrowthTracks(userId),
      analyticsRepository.findWeeklyActivity(userId, weeklyActivitySince),
      analyticsRepository.findSkills(userId),
      analyticsRepository.findAchievements(userId),
    ]);

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    return toAnalyticsResponse({
      user,
      dsaOverview,
      dsaTotalSolved,
      dsaDifficultyGroups,
      growthTracks,
      weeklyActivity,
      skills,
      achievements,
    });
  }
}

export const analyticsService = new AnalyticsService();
