// Project Gutenberg's cover image for an ebook number ("Text#").
const GUTENBERG_COVER_URL =
  'https://www.gutenberg.org/cache/epub/{textNumber}/pg{textNumber}.cover.medium.jpg';

// TODO: make this dynamic. Books don't carry a Gutenberg ebook number yet, so every book shows
// the cover of ebook 10 for now. Once the server stores one per book, pass `book`'s number here.
const PLACEHOLDER_TEXT_NUMBER = 10;

/** The cover image URL for a book. */
export const getBookCoverUrl = (_book) =>
  GUTENBERG_COVER_URL.replaceAll('{textNumber}', String(PLACEHOLDER_TEXT_NUMBER));
