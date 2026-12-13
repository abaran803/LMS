import { generatePath } from 'react-router';

import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's book endpoints. Each resolves with the response's `data` and rejects
// with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

/**
 * `GET /books` (any verified user). One page of the catalogue; deleted books are never listed.
 * @param {{ page?: number, limit?: number, sortBy?: string, sortOrder?: string, search?: string,
 *   genre?: string, isAvailable?: boolean }} params Left-out values use the server's defaults.
 *   `search` matches the title, author or ISBN; `genre` matches exactly, ignoring case.
 * @returns {Promise<{ books: object[], meta: { page: number, limit: number, total: number,
 *   totalPages: number, hasNextPage: boolean, hasPrevPage: boolean } }>}
 */
export const listBooks = async (params) => {
  const { data, meta } = await httpClient.get(API_PATHS.BOOKS.LIST, { params });
  return { books: data, meta };
};

/**
 * `GET /books/:id` (any verified user). One book; a deleted or unknown id is a 404 `NOT_FOUND`.
 * @param {string} bookId
 * @returns {Promise<object>} The book.
 */
export const getBook = async (bookId) => {
  const { data } = await httpClient.get(generatePath(API_PATHS.BOOKS.BY_ID, { bookId }));
  return data;
};

/**
 * `POST /books` (admin). Adds a book to the catalogue; it starts as available.
 * @param {{ title: string, author: string, isbn?: string | null, publisher?: string | null,
 *   publishedYear?: number | null, genre?: string | null, description?: string | null }} body
 *   A taken ISBN is a 409 `CONFLICT`.
 * @returns {Promise<object>} The new book.
 */
export const createBook = async (body) => {
  const { data } = await httpClient.post(API_PATHS.BOOKS.CREATE, body);
  return data;
};

/**
 * `PATCH /books/:id` (admin). Changes the fields sent (at least one); an optional field sent as
 * `null` is cleared. Availability can't be set: only borrowing and reservations change it.
 * @param {string} bookId
 * @param {{ title?: string, author?: string, isbn?: string | null, publisher?: string | null,
 *   publishedYear?: number | null, genre?: string | null, description?: string | null }} body
 *   A deleted or unknown id is a 404 `NOT_FOUND`; an ISBN another book has is a 409 `CONFLICT`.
 * @returns {Promise<object>} The updated book.
 */
export const updateBook = async (bookId, body) => {
  const { data } = await httpClient.patch(generatePath(API_PATHS.BOOKS.UPDATE, { bookId }), body);
  return data;
};

/**
 * `DELETE /books/:id` (admin). Soft-deletes a book: it disappears from every read and its ISBN
 * can be used again. A book that is lent out or reserved is a 409 `CONFLICT`; a missing or
 * already deleted book is a 404 `NOT_FOUND`.
 * @param {string} bookId
 * @returns {Promise<void>} No body (204).
 */
export const deleteBook = async (bookId) => {
  await httpClient.delete(generatePath(API_PATHS.BOOKS.DELETE, { bookId }));
};
