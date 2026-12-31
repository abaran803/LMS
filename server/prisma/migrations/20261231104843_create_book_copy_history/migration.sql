-- CreateTable
CREATE TABLE "book_copy_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_copy_id" UUID NOT NULL,
    "changed_by" UUID NOT NULL,
    "from_status" "book_copy_status",
    "to_status" "book_copy_status" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_copy_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "book_copy_history_book_copy_id_idx" ON "book_copy_history"("book_copy_id");

-- AddForeignKey
ALTER TABLE "book_copy_history" ADD CONSTRAINT "book_copy_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_copy_history" ADD CONSTRAINT "book_copy_history_book_copy_id_fkey" FOREIGN KEY ("book_copy_id") REFERENCES "book_copies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
