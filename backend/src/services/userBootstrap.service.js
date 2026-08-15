import {
  buildCsCoreSubjectDefaults,
  buildDevRoadmapItemDefaults,
  buildDsaOverviewDefaults,
  buildDsaTargetDefaults,
  buildDsaTopicDefaults,
  buildInterviewChecklistDefaults,
  buildInterviewPrepAreaDefaults,
  buildProgressAreaDefaults,
  buildResumeProfileDefaults,
  buildResumeScoreDefaults,
  buildResumeSectionDefaults,
  buildUserStatsDefaults,
} from '../utils/bootstrapDefaults.js';

/**
 * Creates the non-accomplishment structure a brand-new account needs in
 * order for every read-only view to render as a beginner state.
 *
 * This service deliberately receives the transaction client from the
 * caller. Registration owns the transaction boundary so User creation
 * and bootstrap rows commit or roll back together.
 */
class UserBootstrapService {
  /**
   * @param {object} tx - Prisma transaction client
   * @param {{ id: string, email: string, name: string }} user
   */
  async bootstrapNewUser(tx, user) {
    const userId = user.id;

    await tx.userStats.create({ data: buildUserStatsDefaults(userId) });
    await tx.progressArea.createMany({ data: buildProgressAreaDefaults(userId) });

    await tx.dsaOverview.create({ data: buildDsaOverviewDefaults(userId) });
    await tx.dsaTopic.createMany({ data: buildDsaTopicDefaults(userId) });
    await tx.dsaTarget.createMany({ data: buildDsaTargetDefaults(userId) });

    for (const subject of buildCsCoreSubjectDefaults(userId)) {
      const { topics, ...subjectData } = subject;
      await tx.csCoreSubject.create({
        data: {
          ...subjectData,
          topics: {
            create: topics,
          },
        },
      });
    }

    await tx.devRoadmapItem.createMany({ data: buildDevRoadmapItemDefaults(userId) });

    for (const area of buildInterviewPrepAreaDefaults(userId)) {
      const { topics, ...areaData } = area;
      await tx.interviewPrepArea.create({
        data: {
          ...areaData,
          topics: {
            create: topics,
          },
        },
      });
    }
    await tx.interviewChecklistItem.createMany({ data: buildInterviewChecklistDefaults(userId) });

    await tx.resumeProfile.create({ data: buildResumeProfileDefaults(user) });
    await tx.resumeScore.create({ data: buildResumeScoreDefaults(userId) });
    await tx.resumeSection.createMany({ data: buildResumeSectionDefaults(userId) });
  }
}

export const userBootstrapService = new UserBootstrapService();
