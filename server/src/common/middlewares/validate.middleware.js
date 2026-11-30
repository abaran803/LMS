/**
 * Request validation (§8.4).
 *
 * `validate({ params, query, body })` checks each given part of the request against its joi
 * schema and puts the coerced, stripped values on `req.validated.{params,query,body}`. All
 * failures across all parts are collected into one 422 `VALIDATION_ERROR`, so the client sees
 * every problem at once. Controllers read only from `req.validated` (in Express 5 `req.query`
 * is a read-only getter, so the coerced values can't be written back onto the request).
 */
import Joi from 'joi';

import ApiError from '#common/utils/ApiError.js';

/** Request parts that can be validated, in the order their errors are reported. */
const LOCATIONS = Object.freeze(['params', 'query', 'body']);

const VALIDATION_OPTIONS = Object.freeze({
  abortEarly: false,
  stripUnknown: true,
  convert: true,
  // `"email" must be a valid email` → `email must be a valid email`; `field` already says which.
  errors: { wrap: { label: false } },
});

/**
 * @typedef {object} ValidationSchemas
 * @property {import('joi').Schema} [params]
 * @property {import('joi').Schema} [query]
 * @property {import('joi').Schema} [body]
 */

/**
 * Builds the validation middleware for one route. Bad arguments throw a `TypeError` here, when
 * the router is built, instead of on the first request.
 * @param {ValidationSchemas} schemas
 * @returns {import('express').RequestHandler}
 */
export default function validate(schemas) {
  if (!schemas || typeof schemas !== 'object') {
    throw new TypeError('validate: expected an object of { params, query, body } schemas');
  }
  const unknownKeys = Object.keys(schemas).filter((key) => !LOCATIONS.includes(key));
  if (unknownKeys.length > 0) {
    throw new TypeError(`validate: unknown request part(s) ${unknownKeys.join(', ')}`);
  }
  const entries = LOCATIONS.filter((location) => schemas[location] !== undefined).map(
    (location) => [location, schemas[location]],
  );
  if (entries.length === 0) throw new TypeError('validate: at least one schema is required');
  for (const [location, schema] of entries) {
    if (!Joi.isSchema(schema)) throw new TypeError(`validate: "${location}" must be a joi schema`);
  }

  return function validateRequest(req, _res, next) {
    const validated = {};
    const details = [];

    for (const [location, schema] of entries) {
      // express.json() leaves `req.body` undefined when there is no body; validate it as `{}`
      // so a required field reports "is required" instead of "must be of type object".
      const { value, error } = schema.validate(req[location] ?? {}, VALIDATION_OPTIONS);
      if (error) {
        for (const detail of error.details) {
          details.push({ location, field: detail.path.join('.'), message: detail.message });
        }
      } else {
        validated[location] = value;
      }
    }

    if (details.length > 0) return next(ApiError.validation(details));

    // Merge, so a route can chain several `validate()` calls (e.g. a shared params check).
    req.validated = { ...req.validated, ...validated };
    return next();
  };
}
