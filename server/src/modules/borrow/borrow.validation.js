import Joi from 'joi';

/** `POST /loans`: the book to borrow. The borrower is always the signed-in user. */
export const borrowBookBody = Joi.object({
  bookId: Joi.string().uuid().required(),
});
