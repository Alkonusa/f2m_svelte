-- CreateEnum
CREATE TYPE "PoPaymentMethod" AS ENUM ('TRANSFER', 'GIRO', 'CASH');

-- CreateEnum
CREATE TYPE "PoPaymentTermStatus" AS ENUM ('BELUM_BAYAR', 'GIRO_BEREDAR', 'LUNAS');

-- CreateEnum
CREATE TYPE "BillingMethod" AS ENUM ('PROGRES_BULANAN', 'TERMIN_MILESTONE');

-- CreateEnum
CREATE TYPE "ContractBillingStatus" AS ENUM ('DRAFT', 'DIAJUKAN', 'LUNAS');

-- AlterEnum
BEGIN;
CREATE TYPE "SystemRole_new" AS ENUM ('ADMIN', 'DIREKSI', 'PIC_PROYEK', 'PM_PROYEK', 'PURCHASING', 'KEUANGAN');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "SystemRole_new" USING ((CASE WHEN "role"::text = 'LAPANGAN' THEN 'PIC_PROYEK' ELSE "role"::text END)::"SystemRole_new");
ALTER TABLE "project_members" ALTER COLUMN "projectRole" TYPE "SystemRole_new" USING ((CASE WHEN "projectRole" IS NULL THEN NULL WHEN "projectRole"::text = 'LAPANGAN' THEN 'PIC_PROYEK' ELSE "projectRole"::text END)::"SystemRole_new");
ALTER TYPE "SystemRole" RENAME TO "SystemRole_old";
ALTER TYPE "SystemRole_new" RENAME TO "SystemRole";
DROP TYPE "public"."SystemRole_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'PIC_PROYEK';
COMMIT;

-- AlterTable
ALTER TABLE "contracts" ADD COLUMN     "billingMethod" "BillingMethod" NOT NULL DEFAULT 'PROGRES_BULANAN',
ADD COLUMN     "billingTopDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "retentionPeriodMonths" INTEGER;

-- AlterTable
ALTER TABLE "projects" DROP COLUMN "approvalLeadDays",
DROP COLUMN "dpLeadDays",
DROP COLUMN "giroLeadDays",
DROP COLUMN "poLeadDays";

-- AlterTable
ALTER TABLE "purchase_order_items" DROP COLUMN "dpDueDate",
DROP COLUMN "dpPercentage",
DROP COLUMN "giroDate",
DROP COLUMN "maxApprovalDate",
DROP COLUMN "maxPoDate",
DROP COLUMN "productionLeadDays",
DROP COLUMN "settlementDueDate",
DROP COLUMN "settlementTermDays";

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'PIC_PROYEK';

-- CreateTable
CREATE TABLE "monthly_progress_realizations" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "cumulativeProgress" DECIMAL(7,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monthly_progress_realizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_billings" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "submittedDate" DATE NOT NULL,
    "dueDate" DATE NOT NULL,
    "paidDate" DATE,
    "amountNetto" DECIMAL(18,2) NOT NULL,
    "billedProgressPct" DECIMAL(7,4),
    "status" "ContractBillingStatus" NOT NULL DEFAULT 'DIAJUKAN',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contract_billings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "po_payment_terms" (
    "id" TEXT NOT NULL,
    "purchaseOrderItemId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "percentage" DECIMAL(7,4),
    "amount" DECIMAL(18,2) NOT NULL,
    "plannedDate" DATE,
    "paymentMethod" "PoPaymentMethod" NOT NULL DEFAULT 'TRANSFER',
    "status" "PoPaymentTermStatus" NOT NULL DEFAULT 'BELUM_BAYAR',
    "giroNumber" TEXT,
    "giroDueDate" DATE,
    "paidDate" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "po_payment_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "purchaseOrderId" TEXT,
    "poPaymentTermId" TEXT,
    "installmentType" "PaymentType",
    "overdueCycle" INTEGER NOT NULL DEFAULT 0,
    "contractBillingId" TEXT,
    "billingCycle" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "dueDate" DATE NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "monthly_progress_realizations_contractId_idx" ON "monthly_progress_realizations"("contractId");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_progress_realizations_contractId_periodYear_periodM_key" ON "monthly_progress_realizations"("contractId", "periodYear", "periodMonth");

-- CreateIndex
CREATE INDEX "contract_billings_contractId_periodYear_periodMonth_idx" ON "contract_billings"("contractId", "periodYear", "periodMonth");

-- CreateIndex
CREATE INDEX "contract_billings_status_idx" ON "contract_billings"("status");

-- CreateIndex
CREATE INDEX "contract_billings_dueDate_idx" ON "contract_billings"("dueDate");

-- CreateIndex
CREATE INDEX "po_payment_terms_purchaseOrderItemId_sortOrder_idx" ON "po_payment_terms"("purchaseOrderItemId", "sortOrder");

-- CreateIndex
CREATE INDEX "po_payment_terms_status_idx" ON "po_payment_terms"("status");

-- CreateIndex
CREATE INDEX "po_payment_terms_plannedDate_idx" ON "po_payment_terms"("plannedDate");

-- CreateIndex
CREATE INDEX "po_payment_terms_giroDueDate_idx" ON "po_payment_terms"("giroDueDate");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_projectId_idx" ON "notifications"("projectId");

-- CreateIndex
CREATE INDEX "notifications_createdAt_idx" ON "notifications"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_userId_purchaseOrderId_installmentType_overdu_key" ON "notifications"("userId", "purchaseOrderId", "installmentType", "overdueCycle");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_userId_poPaymentTermId_overdueCycle_key" ON "notifications"("userId", "poPaymentTermId", "overdueCycle");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_userId_contractBillingId_billingCycle_key" ON "notifications"("userId", "contractBillingId", "billingCycle");

-- AddForeignKey
ALTER TABLE "monthly_progress_realizations" ADD CONSTRAINT "monthly_progress_realizations_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_billings" ADD CONSTRAINT "contract_billings_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "po_payment_terms" ADD CONSTRAINT "po_payment_terms_purchaseOrderItemId_fkey" FOREIGN KEY ("purchaseOrderItemId") REFERENCES "purchase_order_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "purchase_order_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_poPaymentTermId_fkey" FOREIGN KEY ("poPaymentTermId") REFERENCES "po_payment_terms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_contractBillingId_fkey" FOREIGN KEY ("contractBillingId") REFERENCES "contract_billings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

