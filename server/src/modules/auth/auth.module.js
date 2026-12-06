import sharedHashService from '#common/services/hash.service.js';
import sharedMailService from '#common/services/mail.service.js';
import sharedTokenService from '#common/services/token.service.js';
import config from '#config/index.js';
import sharedDatabase from '#database/index.js';

import AccountTokenRepository from './accountToken.repository.js';
import AuthController from './auth.controller.js';
import authDocs from './auth.docs.js';
import { AUTH_PATH } from './auth.constants.js';
import createAuthRouter from './auth.routes.js';
import AuthService from './auth.service.js';
import RefreshTokenRepository from './refreshToken.repository.js';

/**
 * Register, login, token refresh, logout, password change, email verification and password reset
 * (§14.2), mounted under `API_PREFIX`. `repository` holds the stored refresh tokens,
 * `accountTokenRepository` the one-time email link tokens.
 */
export default class AuthModule {
  path = AUTH_PATH;

  /**
   * @param {{
   *   userModule: import('#modules/user/user.module.js').default,
   *   hashService?: import('#common/services/hash.service.js').HashService,
   *   tokenService?: import('#common/services/token.service.js').TokenService,
   *   mailService?: import('#common/services/mail.service.js').MailService,
   *   database?: import('#database/index.js').Database,
   *   clientUrl?: string,
   * }} deps
   */
  constructor({
    userModule,
    hashService = sharedHashService,
    tokenService = sharedTokenService,
    mailService = sharedMailService,
    database = sharedDatabase,
    clientUrl = config.app.clientUrl,
  }) {
    this.repository = new RefreshTokenRepository();
    this.accountTokenRepository = new AccountTokenRepository();
    this.service = new AuthService({
      userService: userModule.service,
      userRepository: userModule.repository,
      refreshTokenRepository: this.repository,
      accountTokenRepository: this.accountTokenRepository,
      hashService,
      tokenService,
      mailService,
      database,
      clientUrl,
    });
    this.controller = new AuthController({ authService: this.service });
    this.router = createAuthRouter(this.controller);
    this.docs = authDocs;
  }
}
