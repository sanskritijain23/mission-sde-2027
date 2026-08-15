import { dailyMissionsService } from '../services/dailyMissions.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * DailyMissionsController — thin by design, per the pattern established
 * by every other domain. Parses the request, calls one service method,
 * wraps the result via sendSuccess(). No business logic here — the
 * default-task auto-generation, ownership checks, and progress-sync
 * logic all live in DailyMissionsService.
 */
export const dailyMissionsController = {
  list: asyncHandler(async (req, res) => {
    const date = req.query.date ? new Date(`${req.query.date}T00:00:00.000Z`) : undefined;
    const tasks = await dailyMissionsService.getTasksForDate(req.user.id, date);
    return sendSuccess(res, { data: { tasks } });
  }),

  create: asyncHandler(async (req, res) => {
    const task = await dailyMissionsService.createTask(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: task });
  }),

  update: asyncHandler(async (req, res) => {
    const task = await dailyMissionsService.updateTask(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: task });
  }),

  remove: asyncHandler(async (req, res) => {
    await dailyMissionsService.deleteTask(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true, id: req.params.id } });
  }),

  toggle: asyncHandler(async (req, res) => {
    const task = await dailyMissionsService.toggleTask(req.user.id, req.params.id);
    return sendSuccess(res, { data: task });
  }),

  listCategories: asyncHandler(async (req, res) => {
    const categories = await dailyMissionsService.getCategories();
    return sendSuccess(res, { data: { categories } });
  }),
};
