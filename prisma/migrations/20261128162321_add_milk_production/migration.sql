/*
  Warnings:

  - You are about to drop the column `eveningYield` on the `MilkProduction` table. All the data in the column will be lost.
  - You are about to drop the column `morningYield` on the `MilkProduction` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "MilkProduction" DROP COLUMN "eveningYield",
DROP COLUMN "morningYield",
ADD COLUMN     "eveningMilk" DECIMAL(8,2) NOT NULL DEFAULT 0,
ADD COLUMN     "morningMilk" DECIMAL(8,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalMilk" DECIMAL(8,2) NOT NULL DEFAULT 0,
ALTER COLUMN "productionDate" SET DATA TYPE TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "MilkProduction_cowId_idx" ON "MilkProduction"("cowId");
