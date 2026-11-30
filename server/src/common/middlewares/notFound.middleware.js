/**
 * Catch-all for requests no route matched. Registered after every router and before
 * `errorHandler`, which turns the error into the standard 404 envelope (§8.2).
 */
import ApiError from '#common/utils/ApiError.js';

/** @type {import('express').RequestHandler} */
export default function notFound(req, _res, next) {
  // `req.path` leaves out the query string, so nothing the client put there is echoed back.
  next(ApiError.notFound(`Route ${req.method} ${req.path} not found`));
}
