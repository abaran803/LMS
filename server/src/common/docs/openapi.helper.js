/**
 * Builders for OpenAPI 3.0 fragments (pure, no I/O). Every module's `<module>.docs.js` uses them,
 * so all operations document the same envelope (§8.3), the same error shape and the same
 * Bearer security in the same way.
 *
 * - `operation()`: one route (`summary`, `auth`, params, body, success + error responses).
 * - `successResponse()` / `noContentResponse()`: the success envelope with an example.
 * - `errorCase()` / `validationCase()` + `errorResponses()`: every failure of a route, grouped by
 *   status, each one a named example in Swagger UI's example dropdown.
 * - `requestBody()`: form fields first (Swagger UI shows one input per field, enums as
 *   dropdowns), JSON second (with a full example).
 */
import {
  BEARER_SECURITY_SCHEME,
  DOCS_CONTENT_TYPES,
  ERROR_CODES,
  HTTP_STATUS,
} from '#common/constants/index.js';

/** Sample request id used in every error example. */
export const EXAMPLE_REQUEST_ID = '3f0c9a52-7d1e-4b8a-9c61-2e5f4d8b7a10';

/** Who may call an operation. */
export const DOCS_AUTH = Object.freeze({
  /** No token. */
  NONE: 'none',
  /** `Authorization: Bearer <access token>` (Swagger UI's "Authorize" button fills it in). */
  BEARER: 'bearer',
});

/** Short text per status, used to start each response description. */
const STATUS_TEXT = Object.freeze({
  [HTTP_STATUS.OK]: 'OK',
  [HTTP_STATUS.CREATED]: 'Created',
  [HTTP_STATUS.NO_CONTENT]: 'No content',
  [HTTP_STATUS.BAD_REQUEST]: 'Bad request',
  [HTTP_STATUS.UNAUTHORIZED]: 'Unauthenticated',
  [HTTP_STATUS.FORBIDDEN]: 'Forbidden',
  [HTTP_STATUS.NOT_FOUND]: 'Not found',
  [HTTP_STATUS.CONFLICT]: 'Conflict',
  [HTTP_STATUS.PAYLOAD_TOO_LARGE]: 'Payload too large',
  [HTTP_STATUS.UNPROCESSABLE_ENTITY]: 'Validation failed',
  [HTTP_STATUS.TOO_MANY_REQUESTS]: 'Rate limited',
  [HTTP_STATUS.INTERNAL_SERVER_ERROR]: 'Unexpected server error',
  [HTTP_STATUS.SERVICE_UNAVAILABLE]: 'Service unavailable',
});

const REQUEST_ID_HEADER_REF = Object.freeze({ $ref: '#/components/headers/RequestId' });

/**
 * `$ref` to a schema in `components.schemas`.
 * @param {string} name
 */
export function schemaRef(name) {
  return { $ref: `#/components/schemas/${name}` };
}

// ---------------------------------------------------------------------------------------------
// Parameters and bodies
// ---------------------------------------------------------------------------------------------

/**
 * @param {string} name
 * @param {object} schema OpenAPI schema; an `enum` renders as a dropdown.
 * @param {string} description
 */
export function pathParam(name, schema, description) {
  return { name, in: 'path', required: true, description, schema };
}

/**
 * @param {string} name
 * @param {object} schema OpenAPI schema; an `enum` (or a boolean) renders as a dropdown.
 * @param {string} description
 * @param {{ required?: boolean }} [options]
 */
export function queryParam(name, schema, description, { required = false } = {}) {
  return { name, in: 'query', required, description, schema };
}

/**
 * A request body accepted both as form fields and as JSON (the API parses both). Form comes
 * first, so Swagger UI's "Try it out" shows one input per field with enums as dropdowns; switch
 * the content type to JSON to edit `example` instead. Form fields can't send `null`: use JSON
 * to clear a nullable field.
 * @param {{ schema: object, example: object, description?: string, required?: boolean }} options
 */
export function requestBody({ schema, example, description, required = true }) {
  return {
    required,
    ...(description && { description }),
    content: {
      [DOCS_CONTENT_TYPES.FORM]: { schema },
      [DOCS_CONTENT_TYPES.JSON]: { schema, example },
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Success responses
// ---------------------------------------------------------------------------------------------

/**
 * The success envelope (§8.3) around `dataSchema`.
 * @param {object} dataSchema
 * @param {{ withMeta?: boolean, metaSchema?: object }} [options] `meta` = pagination (list
 *   endpoints); `metaSchema` replaces `PaginationMeta` when a list sends more in `meta`.
 */
export function successEnvelope(
  dataSchema,
  { withMeta = false, metaSchema = schemaRef('PaginationMeta') } = {},
) {
  const properties = {
    success: { type: 'boolean', enum: [true] },
    message: { type: 'string' },
    data: dataSchema,
  };
  if (withMeta) properties.meta = metaSchema;
  return {
    type: 'object',
    required: ['success', 'message', 'data', ...(withMeta ? ['meta'] : [])],
    properties,
  };
}

/**
 * A success response (200/201) with the envelope schema and a full example body.
 * @param {object} options
 * @param {string} options.description What the client gets.
 * @param {string} options.message The `message` the endpoint sends.
 * @param {object} [options.dataSchema] Schema of `data`; default `null` (no data).
 * @param {unknown} [options.data] Example `data`.
 * @param {object} [options.meta] Example pagination `meta` (list endpoints).
 * @param {object} [options.metaSchema] Schema of `meta`; default `PaginationMeta`.
 */
export function successResponse({
  description,
  message,
  dataSchema = { type: 'object', nullable: true, description: 'Always `null` here.' },
  data = null,
  meta,
  metaSchema,
}) {
  const withMeta = meta !== undefined;
  return {
    description,
    headers: { 'X-Request-Id': REQUEST_ID_HEADER_REF },
    content: {
      [DOCS_CONTENT_TYPES.JSON]: {
        schema: successEnvelope(dataSchema, { withMeta, ...(metaSchema && { metaSchema }) }),
        example: { success: true, message, data, ...(withMeta && { meta }) },
      },
    },
  };
}

/**
 * 204: no body.
 * @param {string} description
 */
export function noContentResponse(description) {
  return { description, headers: { 'X-Request-Id': REQUEST_ID_HEADER_REF } };
}

// ---------------------------------------------------------------------------------------------
// Error responses
// ---------------------------------------------------------------------------------------------

/**
 * @typedef {object} ErrorCase One way a route can fail (one example in Swagger UI).
 * @property {number} status HTTP status.
 * @property {string} code `error.code` (from `ERROR_CODES`).
 * @property {string} message `error.message`.
 * @property {string} summary When it happens (the example's title).
 * @property {unknown} [details] `error.details`, when the error has any.
 */

/**
 * @param {number} status
 * @param {string} code
 * @param {string} message
 * @param {string} summary When it happens.
 * @param {unknown} [details]
 * @returns {ErrorCase}
 */
export function errorCase(status, code, message, summary, details) {
  return { status, code, message, summary, ...(details !== undefined && { details }) };
}

/**
 * 422 `VALIDATION_ERROR` with the `details[]` the `validate()` middleware sends.
 * @param {string} summary
 * @param {Array<{ location: 'params' | 'query' | 'body', field: string, message: string }>} details
 * @returns {ErrorCase}
 */
export function validationCase(summary, details) {
  return errorCase(
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
    ERROR_CODES.VALIDATION_ERROR,
    'Validation failed',
    summary,
    details,
  );
}

/**
 * Groups error cases by status into OpenAPI responses. Each case becomes a named example (the
 * full error envelope), so a status with several causes (e.g. 403 inactive account vs. email not
 * verified) shows each one.
 * @param {ErrorCase[]} cases
 * @returns {Record<string, object>}
 */
export function errorResponses(cases) {
  /** @type {Map<number, ErrorCase[]>} */
  const byStatus = new Map();
  for (const errCase of cases) {
    byStatus.set(errCase.status, [...(byStatus.get(errCase.status) ?? []), errCase]);
  }

  const responses = {};
  for (const [status, statusCases] of byStatus) {
    const examples = {};
    for (const { code, message, summary, details } of statusCases) {
      let key = code;
      for (let i = 2; key in examples; i += 1) key = `${code}_${i}`;
      examples[key] = {
        summary,
        value: {
          success: false,
          error: { code, message, ...(details !== undefined && { details }) },
          requestId: EXAMPLE_REQUEST_ID,
        },
      };
    }

    const headers = { 'X-Request-Id': REQUEST_ID_HEADER_REF };
    if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
      headers.RateLimit = { $ref: '#/components/headers/RateLimit' };
      headers['RateLimit-Policy'] = { $ref: '#/components/headers/RateLimitPolicy' };
    }

    const causes = statusCases.map((errCase) => errCase.summary).join('; ');
    responses[status] = {
      description: `${STATUS_TEXT[status] ?? 'Error'}: ${causes}`,
      headers,
      content: {
        [DOCS_CONTENT_TYPES.JSON]: { schema: schemaRef('ErrorResponse'), examples },
      },
    };
  }
  return responses;
}

// ---------------------------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------------------------

/**
 * One documented route. The module's tag is added by the docs builder.
 * @param {object} options
 * @param {string} options.summary One line, shown in the route list.
 * @param {string} [options.description] Markdown: rules, side effects, who may call it.
 * @param {string} options.auth One of `DOCS_AUTH`.
 * @param {object[]} [options.parameters] From `pathParam()` / `queryParam()`.
 * @param {object} [options.requestBody] From `requestBody()`.
 * @param {Record<number, object>} options.responses Success response(s) by status.
 * @param {ErrorCase[]} [options.errors] Every way the route can fail.
 */
export function operation({
  summary,
  description,
  auth,
  parameters,
  requestBody: body,
  responses,
  errors = [],
}) {
  if (!Object.values(DOCS_AUTH).includes(auth)) {
    throw new TypeError(`operation "${summary}": auth must be one of ${Object.values(DOCS_AUTH)}`);
  }
  return {
    summary,
    ...(description && { description }),
    // `[]` overrides nothing globally but makes "no token needed" explicit in the UI.
    security: auth === DOCS_AUTH.BEARER ? [{ [BEARER_SECURITY_SCHEME]: [] }] : [],
    ...(parameters?.length && { parameters }),
    ...(body && { requestBody: body }),
    responses: { ...responses, ...errorResponses(errors) },
  };
}
