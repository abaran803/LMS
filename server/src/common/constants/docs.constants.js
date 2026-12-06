/**
 * API documentation (OpenAPI / Swagger UI) constants, shared by `common/docs` and the `docs`
 * module.
 */

/** Root path of Swagger UI (unversioned, like `/health`). */
export const DOCS_PATH = '/docs';

/** Sub-path of the raw OpenAPI document, under `DOCS_PATH`. */
export const DOCS_SPEC_PATH = '/openapi.json';

/** OpenAPI version of the generated document. 3.0 renders enums as dropdowns in Swagger UI. */
export const OPENAPI_VERSION = '3.0.3';

export const API_DOCS_INFO = Object.freeze({
  TITLE: 'LMS API',
  /** Version of the API contract (not the package). Bump it with the `API_PREFIX` version. */
  VERSION: '1.0.0',
});

/** Name of the security scheme behind Swagger UI's "Authorize" button. */
export const BEARER_SECURITY_SCHEME = 'bearerAuth';

/** Request body content types the API accepts (`express.json` and `express.urlencoded`). */
export const DOCS_CONTENT_TYPES = Object.freeze({
  JSON: 'application/json',
  FORM: 'application/x-www-form-urlencoded',
});
