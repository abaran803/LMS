import Joi from 'joi';

/** `POST /reservations`: the book to reserve. The reserver is always the signed-in user. */
export const reserveBookBody = Joi.object({
  bookId: Joi.string().uuid().required(),
});
