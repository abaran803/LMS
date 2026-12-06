import sharedHashService from '#common/services/hash.service.js';

import UserController from './user.controller.js';
import userDocs from './user.docs.js';
import UserRepository from './user.repository.js';
import createUserRouter from './user.routes.js';
import { USER_PATH } from './user.constants.js';
import UserService from './user.service.js';

/** Users and their profiles (§14.1), mounted under `API_PREFIX`. */
export default class UserModule {
  path = USER_PATH;

  /** @param {{ hashService?: import('#common/services/hash.service.js').HashService }} [deps] */
  constructor({ hashService = sharedHashService } = {}) {
    this.repository = new UserRepository();
    this.service = new UserService({ userRepository: this.repository, hashService });
    this.controller = new UserController({ userService: this.service });
    this.router = createUserRouter(this.controller);
    this.docs = userDocs;
  }
}
