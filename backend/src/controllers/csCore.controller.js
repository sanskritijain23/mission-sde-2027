import { csCoreService } from '../services/csCore.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * CsCoreController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const csCoreController = {
  getView: asyncHandler(async (req, res) => {
    const data = await csCoreService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateTopicStatus: asyncHandler(async (req, res) => {
    const topic = await csCoreService.updateTopicStatus(req.user.id, req.params.id, req.body.status);
    return sendSuccess(res, { data: topic });
  }),

  updateSubjectProgress: asyncHandler(async (req, res) => {
    const subject = await csCoreService.updateSubjectProgress(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: subject });
  }),

  createGoal: asyncHandler(async (req, res) => {
    const goal = await csCoreService.createGoal(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: goal });
  }),

  updateGoal: asyncHandler(async (req, res) => {
    const goal = await csCoreService.updateGoal(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: goal });
  }),

  deleteGoal: asyncHandler(async (req, res) => {
    await csCoreService.deleteGoal(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),
};
