import { developmentRoadmapService } from '../services/developmentRoadmap.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * DevelopmentRoadmapController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const developmentRoadmapController = {
  getView: asyncHandler(async (req, res) => {
    const data = await developmentRoadmapService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateItem: asyncHandler(async (req, res) => {
    const item = await developmentRoadmapService.updateItem(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: item });
  }),

  createProject: asyncHandler(async (req, res) => {
    const project = await developmentRoadmapService.createProject(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: project });
  }),

  updateProject: asyncHandler(async (req, res) => {
    const project = await developmentRoadmapService.updateProject(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: project });
  }),

  deleteProject: asyncHandler(async (req, res) => {
    await developmentRoadmapService.deleteProject(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),

  createGoal: asyncHandler(async (req, res) => {
    const goal = await developmentRoadmapService.createGoal(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: goal });
  }),

  updateGoal: asyncHandler(async (req, res) => {
    const goal = await developmentRoadmapService.updateGoal(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: goal });
  }),

  deleteGoal: asyncHandler(async (req, res) => {
    await developmentRoadmapService.deleteGoal(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),
};
