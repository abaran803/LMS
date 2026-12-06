import { Router } from 'express';

import { DOCS_SPEC_PATH } from '#common/constants/index.js';

/** @param {import('./docs.controller.js').default} controller */
export default function createDocsRouter(controller) {
  const router = Router();
  router.get(DOCS_SPEC_PATH, controller.getSpec);
  // The page before the static files: they never serve an index (`index: false`).
  router.get('/', controller.getUi);
  router.use(controller.serveUiAssets);
  return router;
}
