INSERT INTO book_copies (book_id, status, deleted_at)
  (
    SELECT
      b.id,
      CASE
        WHEN EXISTS (SELECT 1 FROM loans l WHERE l.book_id = b.id AND l.returned_at IS NULL) THEN 'borrowed'
        WHEN EXISTS (SELECT 1 FROM reservations r WHERE r.book_id = b.id AND r.status = 'active') THEN 'reserved'
        ELSE 'available'
      END
      ::"book_copy_status",
      b.deleted_at
    FROM books b
);

UPDATE loans l
SET book_copy_id = c.id
FROM book_copies c
WHERE l.book_id = c.book_id;

CREATE UNIQUE INDEX "loans_book_copy_open_key" ON "loans"("book_copy_id") WHERE "returned_at" IS NULL;
