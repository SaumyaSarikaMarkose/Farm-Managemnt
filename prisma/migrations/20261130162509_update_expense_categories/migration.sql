/*
  Warnings:

  - The values [ELECTRICITY,TRANSPORT] on the enum `ExpenseCategory` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ExpenseCategory_new" AS ENUM ('FEED', 'MEDICINE', 'VETERINARY', 'BREEDING', 'SALARY', 'UTILITIES', 'LABOUR', 'TRANSPORTATION', 'AGRICULTURE', 'CLEANING', 'ADMINISTRATION', 'EQUIPMENT', 'MAINTENANCE', 'OTHER');
ALTER TABLE "Expense" ALTER COLUMN "category" TYPE "ExpenseCategory_new" USING ("category"::text::"ExpenseCategory_new");
ALTER TYPE "ExpenseCategory" RENAME TO "ExpenseCategory_old";
ALTER TYPE "ExpenseCategory_new" RENAME TO "ExpenseCategory";
DROP TYPE "public"."ExpenseCategory_old";
COMMIT;
