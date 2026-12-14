-- CreateEnum
CREATE TYPE "reservation_status" AS ENUM ('active', 'collected', 'cancelled', 'expired');

-- CreateTable
CREATE TABLE "reservations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "status" "reservation_status" NOT NULL DEFAULT 'active',
    "reserved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "closed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reservations_user_id_status_idx" ON "reservations"("user_id", "status");

-- CreateIndex
CREATE INDEX "reservations_book_id_idx" ON "reservations"("book_id");

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ----------------------------------------------------------------------------------------------
-- Hand-written (§9): constraints the Prisma schema can't express. Documented on
-- `model Reservation`.
-- ----------------------------------------------------------------------------------------------

-- Each book is a single copy: at most one active reservation per book. Also what stops two
-- concurrent reservations of the same book if the availability check is ever bypassed.
CREATE UNIQUE INDEX "reservations_book_active_key" ON "reservations"("book_id")
  WHERE "status" = 'active';

ALTER TABLE "reservations" ADD CONSTRAINT "reservations_expires_after_reserved_check"
  CHECK ("expires_at" > "reserved_at");

-- `closed_at` is set exactly when the reservation leaves `active` (collected, cancelled, expired).
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_closed_at_status_check"
  CHECK (("status" = 'active') = ("closed_at" IS NULL));
