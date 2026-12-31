export const BOOK_COPY_MODEL = 'bookCopy';
export const BOOK_COPY_HISTORY_MODEL = 'bookCopyHistory';

const PUBLIC_SELECT = {
  id: true,
  createdAt: true,
};

export const BOOK_COPY_PUBLIC_SELECT = Object.freeze({
  bookId: true,
  status: true,
  price: true,
  updatedAt: true,
  deletedAt: true,
  ...PUBLIC_SELECT,
});

export const BOOK_COPY_HISTORY_PUBLIC_SELECT = Object.freeze({
  bookCopyId: true,
  changedBy: true,
  fromStatus: true,
  toStatus: true,
  ...PUBLIC_SELECT,
});
