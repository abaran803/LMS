import { ERROR_CODES } from '@constants/errorCodes.js';
import ApiError from '@services/ApiError.js';

/** Where `applyServerErrors` puts an error no single field owns. Forms show it above submit. */
export const ROOT_SERVER_ERROR = 'root.server';

/**
 * Shows a failed submit on a React Hook Form form. A 422 `VALIDATION_ERROR`'s `details` go on the
 * matching fields (the first one is focused); anything else, such as `INVALID_CREDENTIALS`,
 * `CONFLICT`, a detail for a field the form doesn't have, or a network error, goes on
 * `errors.root.server`. A field counts as the form's when it has a default value, so give every
 * field one in `useForm({ defaultValues })`.
 *
 * Returns the `ApiError`, so the caller can still branch on `code`.
 *
 * @param {import('react-hook-form').UseFormReturn} form the object `useForm` returned
 * @param {unknown} error what the request threw
 * @returns {ApiError}
 */
export const applyServerErrors = (form, error) => {
  const apiError = ApiError.from(error);
  const details = Array.isArray(apiError.details) ? apiError.details : [];

  if (apiError.code !== ERROR_CODES.VALIDATION_ERROR || details.length === 0) {
    form.setError(ROOT_SERVER_ERROR, { type: apiError.code, message: apiError.message });
    return apiError;
  }

  const unmatched = [];
  let shouldFocus = true;
  for (const { field, message } of details) {
    if (field && form.getValues(field) !== undefined) {
      form.setError(field, { type: 'server', message }, { shouldFocus });
      shouldFocus = false;
    } else {
      unmatched.push(message);
    }
  }

  if (unmatched.length > 0) {
    form.setError(ROOT_SERVER_ERROR, { type: apiError.code, message: unmatched.join(' ') });
  }
  return apiError;
};
