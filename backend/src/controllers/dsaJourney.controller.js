import { dsaJourneyService } from '../services/dsaJourney.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * DsaJourneyController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const dsaJourneyController = {
  getView: asyncHandler(async (req, res) => {
    const data = await dsaJourneyService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateOverview: asyncHandler(async (req, res) => {
    const overview = await dsaJourneyService.updateOverview(req.user.id, req.body);
    return sendSuccess(res, { data: overview });
  }),

  createProblem: asyncHandler(async (req, res) => {
    const problem = await dsaJourneyService.createProblem(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: problem });
  }),

  updateProblem: asyncHandler(async (req, res) => {
    const problem = await dsaJourneyService.updateProblem(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: problem });
  }),

  deleteProblem: asyncHandler(async (req, res) => {
    await dsaJourneyService.deleteProblem(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),

  updateTopic: asyncHandler(async (req, res) => {
    const topic = await dsaJourneyService.updateTopic(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: topic });
  }),

  createTarget: asyncHandler(async (req, res) => {
    const target = await dsaJourneyService.createTarget(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, data: target });
  }),

  updateTarget: asyncHandler(async (req, res) => {
    const target = await dsaJourneyService.updateTarget(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { data: target });
  }),

  deleteTarget: asyncHandler(async (req, res) => {
    await dsaJourneyService.deleteTarget(req.user.id, req.params.id);
    return sendSuccess(res, { data: { deleted: true } });
  }),
};
