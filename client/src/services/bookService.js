import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's book endpoints. Each resolves with the response's `data` and rejects
// with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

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
