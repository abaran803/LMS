export const BOOK_COPY_MODEL = 'bookCopy';
export const BOOK_COPY_HISTORY_MODEL = 'bookCopyHistory';

export const BOOK_COPY_PUBLIC_SELECT = Object.freeze({
  id: true,
  bookId: true,
  status: true,
  price: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});

export const BOOK_COPY_HISTORY_PUBLIC_SELECT = Object.freeze({
  id: true,
  bookCopyId: true,
  changedBy: true,
  fromStatus: true,
  toStatus: true,
  createdAt: true,
});
