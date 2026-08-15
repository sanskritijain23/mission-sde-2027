import { resumeService } from '../services/resume.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * ResumeController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const resumeController = {
  getView: asyncHandler(async (req, res) => {
    const data = await resumeService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateProfile: asyncHandler(async (req, res) => {
    const data = await resumeService.updateProfile(req.user.id, req.body);
    return sendSuccess(res, { data });
  }),

  updateScores: asyncHandler(async (req, res) => {
    const data = await resumeService.updateScores(req.user.id, req.body);
    return sendSuccess(res, { data });
  }),

  createSection: asyncHandler(async (req, res) => {
    const data = await resumeService.createSection(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data });
  }),

  updateSection: asyncHandler(async (req, res) => {
    const data = await resumeService.updateSection(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data });
  }),

  deleteSection: asyncHandler(async (req, res) => {
    await resumeService.deleteSection(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),

  createImprovement: asyncHandler(async (req, res) => {
    const data = await resumeService.createImprovement(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data });
  }),

  deleteImprovement: asyncHandler(async (req, res) => {
    await resumeService.deleteImprovement(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),

  createVersion: asyncHandler(async (req, res) => {
    const data = await resumeService.createVersion(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data });
  }),

  updateVersion: asyncHandler(async (req, res) => {
    const data = await resumeService.updateVersion(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data });
  }),

  deleteVersion: asyncHandler(async (req, res) => {
    await resumeService.deleteVersion(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),
};
