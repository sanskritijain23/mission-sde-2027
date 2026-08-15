import { interviewArenaService } from '../services/interviewArena.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * InterviewArenaController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const interviewArenaController = {
  getView: asyncHandler(async (req, res) => {
    const data = await interviewArenaService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateChecklistItem: asyncHandler(async (req, res) => {
    const item = await interviewArenaService.updateChecklistItem(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: item });
  }),

  updatePrepTopicStatus: asyncHandler(async (req, res) => {
    const topic = await interviewArenaService.updatePrepTopicStatus(
      req.user.id,
      req.params.id,
      req.body.status
    );
    return sendSuccess(res, { data: topic });
  }),

  updatePrepArea: asyncHandler(async (req, res) => {
    const area = await interviewArenaService.updatePrepArea(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: area });
  }),

  createCompany: asyncHandler(async (req, res) => {
    const company = await interviewArenaService.createCompany(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: company });
  }),

  updateCompany: asyncHandler(async (req, res) => {
    const company = await interviewArenaService.updateCompany(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: company });
  }),

  deleteCompany: asyncHandler(async (req, res) => {
    await interviewArenaService.deleteCompany(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),
};
