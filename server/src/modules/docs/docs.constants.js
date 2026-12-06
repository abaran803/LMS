/**
 * Docs module constants. The mount path (`DOCS_PATH`) and the spec path (`DOCS_SPEC_PATH`) are in
 * `#common/constants` (docs.constants.js).
 */
import { ACCOUNT_TYPES, PAGINATION, REQUEST_ID_HEADER } from '#common/constants/index.js';

/** Swagger UI options (https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/). */
export const SWAGGER_UI_OPTIONS = Object.freeze({
  customSiteTitle: 'LMS API docs',
  // Hides the Swagger branding bar (it only links to swagger.io). Must be a string: without it
  // swagger-ui-express writes `undefined` into the page CSS.
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: {
    // Keeps the "Authorize" token across page reloads (stored in the browser's localStorage).
    persistAuthorization: true,
    displayRequestDuration: true,
    // Search box over tags and routes.
    filter: true,
    docExpansion: 'list',
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 3,
  },
});

/** Markdown shown at the top of the docs page (`info.description`). */
export const DOCS_DESCRIPTION = `
REST API of the LMS server.

**Authentication.** Routes with a lock need \`Authorization: Bearer <access token>\`. Get a token
from \`POST /auth/login\` (or \`/auth/register\`), click **Authorize** at the top and paste
\`data.tokens.accessToken\` (the token only, without \`Bearer\`). It expires after 15 minutes by
default (401 \`TOKEN_EXPIRED\`): call \`POST /auth/refresh\` with the refresh token, which works
**once** (use the new one from each response). An unverified account's token only works on
\`GET /users/me\` (403 \`EMAIL_NOT_VERIFIED\` elsewhere). Admin routes need an
\`${ACCOUNT_TYPES.ADMIN}\` account (\`npm run db:seed\` creates one in development).

**Request bodies.** JSON or form fields (\`application/x-www-form-urlencoded\`). "Try it out"
shows the form by default, with a dropdown for every field that has fixed values; pick
\`application/json\` in the content type list to send JSON (needed to send \`null\`). Unknown
fields are dropped.

**Responses.** Every response has the same envelope:

- success: \`{ "success": true, "message": "…", "data": …, "meta"?: { pagination } }\`
- error: \`{ "success": false, "error": { "code", "message", "details"? }, "requestId" }\`

Branch on \`error.code\`, never on \`message\`. Validation errors (422 \`VALIDATION_ERROR\`) list
every problem in \`error.details[]\` as \`{ location, field, message }\`. Each response's examples
dropdown shows every case for that status.

**Lists** take \`page\` (from 1) and \`limit\` (default ${PAGINATION.DEFAULT_LIMIT}, max
${PAGINATION.MAX_LIMIT}) and return \`meta\`.

**Rate limits.** Every \`/api\` route shares a per-IP limit (\`RATE_LIMIT_MAX\` per
\`RATE_LIMIT_WINDOW_MS\`, default 300 per 15 minutes); credential routes also have 10 per 15
minutes. Over the limit: 429 \`RATE_LIMITED\` with \`RateLimit\` headers.

**Request id.** Every response carries \`${REQUEST_ID_HEADER}\` (yours, if you send a valid one).
`.trim();
