import { DOCS_PATH } from '#common/constants/index.js';

import DocsController from './docs.controller.js';
import createDocsRouter from './docs.routes.js';
import DocsService from './docs.service.js';

/**
 * Swagger UI at `/docs` and the OpenAPI document at `/docs/openapi.json` (unversioned, at the
 * root like `/health`). The document is built from the `docs` of the modules passed in, so it
 * must be created after them. Registered only when `API_DOCS_ENABLED` is on.
 */
export default class DocsModule {
  path = DOCS_PATH;

  /**
   * @param {object} deps
   * @param {readonly import('./docs.service.js').DocumentedModule[]} deps.rootModules
   * @param {readonly import('./docs.service.js').DocumentedModule[]} deps.apiModules
   * @param {string} deps.apiPrefix
   */
  constructor({ rootModules, apiModules, apiPrefix }) {
    this.service = new DocsService({ rootModules, apiModules, apiPrefix });
    this.controller = new DocsController({ docsService: this.service });
    this.router = createDocsRouter(this.controller);
  }
}
