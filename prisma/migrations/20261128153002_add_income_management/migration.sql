-- CreateEnum
CREATE TYPE "IncomeCategory" AS ENUM ('MILK_SALE', 'COW_SALE', 'CALF_SALE', 'MANURE_SALE', 'OTHER');

-- CreateTable
CREATE TABLE "Income" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "category" "IncomeCategory" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "incomeDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "reference" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Income_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Income_partnerId_idx" ON "Income"("partnerId");

-- CreateIndex
CREATE INDEX "Income_recordedById_idx" ON "Income"("recordedById");

-- CreateIndex
CREATE INDEX "Income_category_idx" ON "Income"("category");

-- CreateIndex
CREATE INDEX "Income_incomeDate_idx" ON "Income"("incomeDate");

-- CreateIndex
CREATE INDEX "Income_status_idx" ON "Income"("status");

-- AddForeignKey
ALTER TABLE "Income" ADD CONSTRAINT "Income_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Income" ADD CONSTRAINT "Income_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
