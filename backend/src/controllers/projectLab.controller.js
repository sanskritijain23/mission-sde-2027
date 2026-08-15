import { projectLabService } from '../services/projectLab.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * ProjectLabController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const projectLabController = {
  getView: asyncHandler(async (req, res) => {
    const data = await projectLabService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  createProject: asyncHandler(async (req, res) => {
    const project = await projectLabService.createProject(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: project });
  }),

  updateProject: asyncHandler(async (req, res) => {
    const project = await projectLabService.updateProject(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: project });
  }),

  deleteProject: asyncHandler(async (req, res) => {
    await projectLabService.deleteProject(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),

  updateProgress: asyncHandler(async (req, res) => {
    const project = await projectLabService.updateProgress(
      req.user.id,
      req.params.id,
      req.body.progressCurrent
    );
    return sendSuccess(res, { data: project });
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const project = await projectLabService.updateStatus(req.user.id, req.params.id, req.body.status);
    return sendSuccess(res, { data: project });
  }),
};
