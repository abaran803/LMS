import swaggerUi from 'swagger-ui-express';

import { DOCS_SPEC_PATH, HTTP_STATUS } from '#common/constants/index.js';

import { SWAGGER_UI_OPTIONS } from './docs.constants.js';

export default class DocsController {
  /** @type {import('express').RequestHandler} The Swagger UI HTML page. */
  #uiPage;

  /** @param {{ docsService: import('./docs.service.js').default }} deps */
  constructor({ docsService }) {
    this.docsService = docsService;
    // The page loads the document from `/docs/openapi.json` (relative, so it follows the mount
    // path) instead of embedding it. Embedding is broken in swagger-ui-express 5:
    // `serveFiles()` defaults `swaggerUrl` to `{}`, which the page then fetches instead of the
    // embedded document, leaving the UI empty.
    const options = { ...SWAGGER_UI_OPTIONS, swaggerUrl: `.${DOCS_SPEC_PATH}` };
    this.#uiPage = swaggerUi.setup(null, options);
    /** Static Swagger UI files, plus `swagger-ui-init.js` with the options above. */
    this.serveUiAssets = swaggerUi.serveFiles(null, options);
  }

  /**
   * The Swagger UI page. Its assets are relative (`./swagger-ui.css`), so `/docs` is redirected
   * to `/docs/`, where they resolve under the docs path.
   * @type {import('express').RequestHandler}
   */
  getUi = (req, res, next) => {
    const queryStart = req.originalUrl.indexOf('?');
    const pathname = queryStart === -1 ? req.originalUrl : req.originalUrl.slice(0, queryStart);
    if (!pathname.endsWith('/')) {
      const query = queryStart === -1 ? '' : req.originalUrl.slice(queryStart);
      return res.redirect(HTTP_STATUS.MOVED_PERMANENTLY, `${pathname}/${query}`);
    }
    return this.#uiPage(req, res, next);
  };

  /**
   * The raw OpenAPI document. Sent as is, not in the `ApiResponse` envelope, because tools
   * (code generators, Postman/Bruno imports) expect a bare OpenAPI document.
   * @type {import('express').RequestHandler}
   */
  getSpec = (_req, res) => res.status(HTTP_STATUS.OK).json(this.docsService.getDocument());
}
