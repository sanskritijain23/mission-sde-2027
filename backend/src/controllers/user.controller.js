import { userService } from '../services/user.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * UserController — thin by design. Parses the request, calls one
 * service method, wraps the result via sendSuccess(). No business logic,
 * no direct database access — ever.
 */
export const userController = {
  getMe: asyncHandler(async (req, res) => {
    const data = await userService.getMe(req.user.id);
    return sendSuccess(res, { data });
  }),

  updateMe: asyncHandler(async (req, res) => {
    const data = await userService.updateProfile(req.user.id, req.body);
    return sendSuccess(res, { data });
  }),

  changePassword: asyncHandler(async (req, res) => {
    await userService.changePassword(req.user.id, req.body);
    return sendSuccess(res, { data: null });
  }),

  deleteMe: asyncHandler(async (req, res) => {
    await userService.deleteAccount(req.user.id);
    return sendSuccess(res, { data: null });
  }),
};
