-- CreateEnum
CREATE TYPE "account_type" AS ENUM ('user', 'admin');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "account_type" "account_type" NOT NULL DEFAULT 'user',
    "country" VARCHAR(100),
    "state" VARCHAR(100),
    "city" VARCHAR(100),
    "address" VARCHAR(500),
    "postal_code" VARCHAR(20),
    "country_code" VARCHAR(4),
    "phone_number" VARCHAR(15),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "users_account_type_idx" ON "users"("account_type");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- ----------------------------------------------------------------------------------------------
-- Hand-written (§9): constraints the Prisma schema can't express. Documented on `model User`.
-- ----------------------------------------------------------------------------------------------

-- One active account per email. Soft-deleted rows don't count, so their email can be reused.
CREATE UNIQUE INDEX "users_email_active_key" ON "users"("email") WHERE "deleted_at" IS NULL;

-- Emails are stored lowercase, which makes the unique index above case-insensitive while
-- `email = $1` lookups (with the soft-delete filter) can still use it.
ALTER TABLE "users" ADD CONSTRAINT "users_email_lowercase_check" CHECK ("email" = LOWER("email"));

-- The dialing code and the phone number are set and cleared together.
ALTER TABLE "users" ADD CONSTRAINT "users_phone_pair_check"
  CHECK (("country_code" IS NULL) = ("phone_number" IS NULL));
