-- Convert user roles from ADMIN/VIEWER to PUSAT/CABANG.
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
CREATE TYPE "UserRole" AS ENUM ('PUSAT', 'CABANG');

ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users"
  ALTER COLUMN "role" TYPE "UserRole"
  USING (
    CASE
      WHEN "role"::text = 'ADMIN' THEN 'PUSAT'
      ELSE 'CABANG'
    END
  )::"UserRole";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'CABANG';
DROP TYPE "UserRole_old";

-- Branch master data.
CREATE TABLE "branches" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "branches_code_key" ON "branches"("code");

INSERT INTO "branches" ("id", "code", "name", "status", "createdAt", "updatedAt")
VALUES ('branch_pusat', 'PUSAT', 'Pusat', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "branches" ("id", "code", "name", "status", "createdAt", "updatedAt")
VALUES ('branch_default', 'CABANG-UTAMA', 'Cabang Utama', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Scope existing operational data to the default branch.
ALTER TABLE "users" ADD COLUMN "branchId" TEXT;
UPDATE "users"
SET "branchId" = CASE
  WHEN "role" = 'PUSAT' THEN 'branch_pusat'
  ELSE 'branch_default'
END;

ALTER TABLE "categories" ADD COLUMN "branchId" TEXT;
UPDATE "categories" SET "branchId" = 'branch_default';
ALTER TABLE "categories" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "suppliers" ADD COLUMN "branchId" TEXT;
UPDATE "suppliers" SET "branchId" = 'branch_default';
ALTER TABLE "suppliers" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "items" ADD COLUMN "branchId" TEXT;
UPDATE "items" SET "branchId" = 'branch_default';
ALTER TABLE "items" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "stock_transactions" ADD COLUMN "branchId" TEXT;
UPDATE "stock_transactions" SET "branchId" = 'branch_default';
ALTER TABLE "stock_transactions" ALTER COLUMN "branchId" SET NOT NULL;

-- Item codes are unique per branch.
DROP INDEX "items_code_key";
CREATE UNIQUE INDEX "items_branchId_code_key" ON "items"("branchId", "code");

CREATE INDEX "users_branchId_idx" ON "users"("branchId");
CREATE INDEX "categories_branchId_idx" ON "categories"("branchId");
CREATE INDEX "suppliers_branchId_idx" ON "suppliers"("branchId");
CREATE INDEX "items_branchId_idx" ON "items"("branchId");
CREATE INDEX "stock_transactions_branchId_idx" ON "stock_transactions"("branchId");

ALTER TABLE "users" ADD CONSTRAINT "users_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "items" ADD CONSTRAINT "items_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_transactions" ADD CONSTRAINT "stock_transactions_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
