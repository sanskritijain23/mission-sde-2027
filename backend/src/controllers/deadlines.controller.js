import { deadlinesService } from '../services/deadlines.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * DeadlinesController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const deadlinesController = {
  getView: asyncHandler(async (req, res) => {
    const data = await deadlinesService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  create: asyncHandler(async (req, res) => {
    const deadline = await deadlinesService.createDeadline(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: deadline });
  }),

  update: asyncHandler(async (req, res) => {
    const deadline = await deadlinesService.updateDeadline(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: deadline });
  }),

  remove: asyncHandler(async (req, res) => {
    await deadlinesService.deleteDeadline(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true, id: req.params.id } });
  }),
};
