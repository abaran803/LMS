-- CreateTable
CREATE TABLE "books" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "author" VARCHAR(255) NOT NULL,
    "isbn" VARCHAR(13),
    "publisher" VARCHAR(255),
    "published_year" SMALLINT,
    "genre" VARCHAR(100),
    "description" VARCHAR(2000),
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "books_title_idx" ON "books"("title");

-- CreateIndex
CREATE INDEX "books_author_idx" ON "books"("author");

-- ----------------------------------------------------------------------------------------------
-- Hand-written (§9): constraints the Prisma schema can't express. Documented on `model Book`.
-- ----------------------------------------------------------------------------------------------

-- One active book per ISBN. Soft-deleted rows don't count, so the ISBN can be added again.
CREATE UNIQUE INDEX "books_isbn_active_key" ON "books"("isbn") WHERE "deleted_at" IS NULL;

-- ISBNs are stored normalized (no hyphens or spaces): 9 digits plus a digit or X (ISBN-10), or
-- 13 digits (ISBN-13). Keeps the unique index above from missing "0-306-40615-2" vs "0306406152".
ALTER TABLE "books" ADD CONSTRAINT "books_isbn_format_check"
  CHECK ("isbn" ~ '^([0-9]{9}[0-9X]|[0-9]{13})$');
