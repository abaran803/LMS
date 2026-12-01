import ApiResponse from '#common/utils/ApiResponse.js';

import { USER_MESSAGES } from './user.constants.js';

export default class UserController {
  /** @param {{ userService: import('./user.service.js').default }} deps */
  constructor({ userService }) {
    this.userService = userService;
  }

  /** @type {import('express').RequestHandler} */
  getMe = async (req, res) => {
    const user = await this.userService.getById(req.user.id);
    return ApiResponse.ok(res, user, USER_MESSAGES.PROFILE_FETCHED);
  };

  /** @type {import('express').RequestHandler} */
  updateMe = async (req, res) => {
    const user = await this.userService.updateProfile(req.user.id, req.validated.body);
    return ApiResponse.ok(res, user, USER_MESSAGES.PROFILE_UPDATED);
  };

  /** @type {import('express').RequestHandler} */
  list = async (req, res) => {
    const { users, meta } = await this.userService.list(req.validated.query);
    return ApiResponse.ok(res, users, USER_MESSAGES.LISTED, meta);
  };

  /** @type {import('express').RequestHandler} */
  create = async (req, res) => {
    const user = await this.userService.create(req.validated.body);
    return ApiResponse.created(res, user, USER_MESSAGES.CREATED);
  };

  /** @type {import('express').RequestHandler} */
  getById = async (req, res) => {
    const user = await this.userService.getById(req.validated.params.id);
    return ApiResponse.ok(res, user, USER_MESSAGES.FETCHED);
  };

  /** @type {import('express').RequestHandler} */
  update = async (req, res) => {
    const user = await this.userService.update(
      req.user.id,
      req.validated.params.id,
      req.validated.body,
    );
    return ApiResponse.ok(res, user, USER_MESSAGES.UPDATED);
  };

  /** @type {import('express').RequestHandler} */
  delete = async (req, res) => {
    await this.userService.delete(req.user.id, req.validated.params.id);
    return ApiResponse.noContent(res);
  };
}
