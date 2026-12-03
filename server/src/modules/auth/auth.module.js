import sharedHashService from '#common/services/hash.service.js';
import sharedTokenService from '#common/services/token.service.js';
import sharedDatabase from '#database/index.js';

import AuthController from './auth.controller.js';
import { AUTH_PATH } from './auth.constants.js';
import createAuthRouter from './auth.routes.js';
import AuthService from './auth.service.js';
import RefreshTokenRepository from './refreshToken.repository.js';

/**
 * Register, login, token refresh, logout and password change (§14.2), mounted under
 * `API_PREFIX`. Its repository holds the stored refresh tokens.
 */
export default class AuthModule {
  path = AUTH_PATH;

  /**
   * @param {{
   *   userModule: import('#modules/user/user.module.js').default,
   *   hashService?: import('#common/services/hash.service.js').HashService,
   *   tokenService?: import('#common/services/token.service.js').TokenService,
   *   database?: import('#database/index.js').Database,
   * }} deps
   */
  constructor({
    userModule,
    hashService = sharedHashService,
    tokenService = sharedTokenService,
    database = sharedDatabase,
  }) {
    this.repository = new RefreshTokenRepository();
    this.service = new AuthService({
      userService: userModule.service,
      userRepository: userModule.repository,
      refreshTokenRepository: this.repository,
      hashService,
      tokenService,
      database,
    });
    this.controller = new AuthController({ authService: this.service });
    this.router = createAuthRouter(this.controller);
  }
}
