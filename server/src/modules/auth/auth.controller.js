import ApiResponse from '#common/utils/ApiResponse.js';

import { AUTH_MODULE_MESSAGES } from './auth.constants.js';

export default class AuthController {
  /** @param {{ authService: import('./auth.service.js').default }} deps */
  constructor({ authService }) {
    this.authService = authService;
  }

  /** @type {import('express').RequestHandler} */
  register = async (req, res) => {
    const result = await this.authService.register(req.validated.body);
    return ApiResponse.created(res, result, AUTH_MODULE_MESSAGES.REGISTERED);
  };

  /** @type {import('express').RequestHandler} */
  login = async (req, res) => {
    const result = await this.authService.login(req.validated.body);
    return ApiResponse.ok(res, result, AUTH_MODULE_MESSAGES.LOGGED_IN);
  };

  /** @type {import('express').RequestHandler} */
  refresh = async (req, res) => {
    const result = await this.authService.refresh(req.validated.body);
    return ApiResponse.ok(res, result, AUTH_MODULE_MESSAGES.REFRESHED);
  };

  /** @type {import('express').RequestHandler} */
  logout = async (req, res) => {
    await this.authService.logout(req.validated.body);
    return ApiResponse.noContent(res);
  };

  /** @type {import('express').RequestHandler} */
  changePassword = async (req, res) => {
    await this.authService.changePassword(req.user, req.validated.body);
    return ApiResponse.noContent(res);
  };
}
