import { dashboardService } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * DashboardController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 *
 * The first fully implemented domain in this backend (Phase 3). Wired to
 * DashboardService.getView(), which composes real Prisma queries via
 * DashboardRepository and reshapes them via the mapper layer into the
 * exact shape the frontend's fetchDashboardView() expects.
 */
export const dashboardController = {
  getView: asyncHandler(async (req, res) => {
    const data = await dashboardService.getView(req.user.id);
    return sendSuccess(res, { data });
  }),
};
