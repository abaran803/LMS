import sharedHashService from '#common/services/hash.service.js';
import sharedTokenService from '#common/services/token.service.js';

import AuthController from './auth.controller.js';
import { AUTH_PATH } from './auth.constants.js';
import createAuthRouter from './auth.routes.js';
import AuthService from './auth.service.js';

/** Register, login, token refresh and password change (§14.2), mounted under `API_PREFIX`. No repository. */
export default class AuthModule {
  path = AUTH_PATH;

  /**
   * @param {{
   *   userModule: import('#modules/user/user.module.js').default,
   *   hashService?: import('#common/services/hash.service.js').HashService,
   *   tokenService?: import('#common/services/token.service.js').TokenService,
   * }} deps
   */
  constructor({ userModule, hashService = sharedHashService, tokenService = sharedTokenService }) {
    this.service = new AuthService({
      userService: userModule.service,
      userRepository: userModule.repository,
      hashService,
      tokenService,
    });
    this.controller = new AuthController({ authService: this.service });
    this.router = createAuthRouter(this.controller);
  }
}
