import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COOKIE_NAMES } from '../config/constants.js';
import { isProduction } from '../config/env.js';

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  // 'lax' works for local dev (same-site: same registrable domain,
  // different port). In production the frontend and backend may be on
  // entirely different origins/domains, which browsers treat as
  // cross-site — that requires SameSite=None, which in turn requires
  // Secure (already true whenever sameSite is 'none' here, since both
  // are driven by isProduction).
  sameSite: isProduction ? 'none' : 'lax',
  // Scoped to the whole /auth path (not just /auth/refresh) so both
  // POST /auth/refresh and POST /auth/logout receive this cookie —
  // a path scoped to a single endpoint means the cookie is silently
  // absent on sibling endpoints under the same router.
  path: '/api/v1/auth',
};

export const authController = {
  register: asyncHandler(async (req, res) => {
    const { accessToken, refreshToken, user } = await authService.register(req.body);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, REFRESH_COOKIE_OPTIONS);
    return sendSuccess(res, { statusCode: 201, data: { accessToken, user } });
  }),

  login: asyncHandler(async (req, res) => {
    const { accessToken, refreshToken, user } = await authService.login(req.body);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, REFRESH_COOKIE_OPTIONS);
    return sendSuccess(res, { data: { accessToken, user } });
  }),

  refresh: asyncHandler(async (req, res) => {
    const rawRefreshToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
    const { accessToken, refreshToken, user } = await authService.refresh(rawRefreshToken);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, REFRESH_COOKIE_OPTIONS);
    return sendSuccess(res, { data: { accessToken, user } });
  }),

  logout: asyncHandler(async (req, res) => {
    const rawRefreshToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
    await authService.logout(rawRefreshToken);
    res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, REFRESH_COOKIE_OPTIONS);
    return sendSuccess(res, { data: null });
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id);
    return sendSuccess(res, { data: user });
  }),
};
