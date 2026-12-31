-- Audit hardening:
-- 1) tokenVersion untuk revokasi sesi saat password diganti/direset.
-- 2) Sanitasi username lama (hasil migrasi email) agar selalu lolos loginSchema.
-- 3) CHECK integritas bisnis & unique index yang selama ini hanya dijaga aplikasi.

ALTER TABLE "users" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- Username tidak valid menurut ^[a-z0-9][a-z0-9._-]{1,31}$ (termasuk huruf besar)
-- dinormalisasi: huruf kecil, karakter terlarang -> '-', awalan non-alfanumerik
-- dibuang, lalu diberi suffix unik dari id (maks. 32 karakter, minimal 2).
UPDATE "users" AS u
SET "username" = CASE
  WHEN s.sanitized = '' THEN 'u-' || left(u."id", 6)
  ELSE left(s.sanitized || '-' || left(u."id", 6), 32)
END
FROM (
  SELECT "id",
         left(regexp_replace(regexp_replace(lower("username"), '[^a-z0-9._-]', '-', 'g'), '^[^a-z0-9]+', ''), 25) AS sanitized
  FROM "users"
) AS s
WHERE u."id" = s."id"
  AND u."username" !~ '^[a-z0-9][a-z0-9._-]{1,31}$';

ALTER TABLE "projects" ADD CONSTRAINT "projects_cashflow_months_valid"
  CHECK ("cashFlowStartMonth" BETWEEN 1 AND 12 AND "cashFlowEndMonth" BETWEEN 1 AND 12);

ALTER TABLE "contracts" ADD CONSTRAINT "contracts_values_valid"
  CHECK ("contractValue" >= 0 AND "dpPercentage" BETWEEN 0 AND 100 AND "retentionPercentage" BETWEEN 0 AND 100 AND "billingTopDays" >= 0);

ALTER TABLE "monthly_progress_plans" ADD CONSTRAINT "monthly_progress_plans_valid"
  CHECK ("periodMonth" BETWEEN 1 AND 12 AND "cumulativeProgress" BETWEEN 0 AND 100);

ALTER TABLE "monthly_progress_realizations" ADD CONSTRAINT "monthly_progress_realizations_valid"
  CHECK ("periodMonth" BETWEEN 1 AND 12 AND "cumulativeProgress" BETWEEN 0 AND 100);

ALTER TABLE "contract_billings" ADD CONSTRAINT "contract_billings_valid"
  CHECK ("periodMonth" BETWEEN 1 AND 12 AND "amountNetto" >= 0 AND ("billedProgressPct" IS NULL OR "billedProgressPct" BETWEEN 0 AND 100));

ALTER TABLE "material_budget_items" ADD CONSTRAINT "material_budget_items_valid"
  CHECK ("pbBudgetValue" >= 0 AND ("pnValue" IS NULL OR "pnValue" >= 0));

ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_valid"
  CHECK ("poValue" >= 0);

ALTER TABLE "po_payment_terms" ADD CONSTRAINT "po_payment_terms_valid"
  CHECK ("amount" >= 0 AND ("percentage" IS NULL OR "percentage" BETWEEN 0 AND 100));

-- Tepat satu kontrak UTAMA per proyek (dijaga DB, bukan hanya aplikasi).
CREATE UNIQUE INDEX "contracts_one_main_per_project_key"
  ON "contracts" ("projectId") WHERE "type" = 'UTAMA';

-- Nomor invoice/BAPP unik per kontrak.
CREATE UNIQUE INDEX "contract_billings_contractId_invoiceNumber_key"
  ON "contract_billings" ("contractId", "invoiceNumber");
