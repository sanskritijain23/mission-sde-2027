import { analyticsService } from '../services/analytics.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * AnalyticsController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 *
 * GET /api/v1/analytics is the only route: a single composed, read-only
 * view for the frontend's Analytics page (see docs/api/analytics.md).
 */
export const analyticsController = {
  getView: asyncHandler(async (req, res) => {
    const data = await analyticsService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),
};
