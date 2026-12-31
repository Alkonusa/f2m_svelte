"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// prisma/seed.ts
var import_client = require("@prisma/client");
var import_bcryptjs = require("bcryptjs");
var import_decimal23 = __toESM(require("decimal.js"), 1);
var import_date_fns6 = require("date-fns");

// src/lib/core/engine/decimal.ts
var import_decimal = __toESM(require("decimal.js"), 1);
import_decimal.default.set({
  precision: 40,
  rounding: import_decimal.default.ROUND_HALF_UP,
  toExpNeg: -40,
  toExpPos: 40
});
var ZERO = new import_decimal.default(0);
var HUNDRED = new import_decimal.default(100);
var MONEY_DECIMAL_PLACES = 2;
var PERCENT_DECIMAL_PLACES = 4;
function toDecimal(value, field = "nilai") {
  if (value === null || value === void 0) {
    throw new TypeError(`Nilai ${field} wajib diisi.`);
  }
  const result = value instanceof import_decimal.default ? value : new import_decimal.default(value);
  if (!result.isFinite()) {
    throw new TypeError(`Nilai ${field} tidak valid (harus angka finite).`);
  }
  return result;
}
function roundMoney(value, field = "nominal") {
  return toDecimal(value, field).toDecimalPlaces(MONEY_DECIMAL_PLACES, import_decimal.default.ROUND_HALF_UP);
}
function roundPercent(value, field = "persentase") {
  return toDecimal(value, field).toDecimalPlaces(PERCENT_DECIMAL_PLACES, import_decimal.default.ROUND_HALF_UP);
}
function assertPercentageRange(value, field = "persentase", min = 0, max = 100) {
  const parsed = toDecimal(value, field);
  if (parsed.lt(min) || parsed.gt(max)) {
    throw new RangeError(`Nilai ${field} harus berada di antara ${min} dan ${max}.`);
  }
  return parsed;
}

// src/lib/core/engine/period.ts
var import_date_fns = require("date-fns");
function assertPeriod(period, field = "periode") {
  const { periodYear, periodMonth } = period;
  if (!Number.isInteger(periodYear) || periodYear < 1900 || periodYear > 9999) {
    throw new RangeError(`Tahun pada ${field} tidak valid: ${String(periodYear)}.`);
  }
  if (!Number.isInteger(periodMonth) || periodMonth < 1 || periodMonth > 12) {
    throw new RangeError(`Bulan pada ${field} harus 1\u201312, diterima: ${String(periodMonth)}.`);
  }
}
function periodIndex(period) {
  assertPeriod(period);
  return period.periodYear * 12 + period.periodMonth;
}
function periodKey(period) {
  assertPeriod(period);
  return `${period.periodYear}-${String(period.periodMonth).padStart(2, "0")}`;
}
function comparePeriod(a, b) {
  return periodIndex(a) - periodIndex(b);
}
function periodFromDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("Tanggal tidak valid untuk ekstraksi periode.");
  }
  return {
    periodYear: (0, import_date_fns.getYear)(date),
    periodMonth: (0, import_date_fns.getMonth)(date) + 1
  };
}

// src/lib/core/engine/calendarDate.ts
var import_date_fns2 = require("date-fns");

// src/lib/core/engine/poSplitter.ts
var import_decimal2 = require("decimal.js");

// src/lib/core/engine/cashInCalculator.ts
var DEFAULT_CONTRACT_DP_PERCENTAGE = "20";
var DEFAULT_CONTRACT_RETENTION_PERCENTAGE = "5";
function resolvePercentage(value, fallback, field) {
  return roundPercent(assertPercentageRange(value ?? fallback, field));
}
function calculateProgressDeltas(plans) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = plans.map((plan) => {
    assertPeriod(plan, "periode progres");
    const key = periodKey(plan);
    if (seen.has(key)) {
      throw new RangeError(`Periode progres ${key} duplikat untuk kontrak yang sama.`);
    }
    seen.add(key);
    return {
      periodYear: plan.periodYear,
      periodMonth: plan.periodMonth,
      cumulativeProgress: roundPercent(
        assertPercentageRange(plan.cumulativeProgress, `cumulativeProgress ${key}`)
      )
    };
  });
  normalized.sort(comparePeriod);
  let previous = ZERO;
  const rows = [];
  for (const plan of normalized) {
    if (plan.cumulativeProgress.lt(previous)) {
      throw new RangeError(
        `Progres kumulatif menurun pada ${periodKey(plan)}: ${plan.cumulativeProgress.toFixed(4)} < ${previous.toFixed(4)}.`
      );
    }
    rows.push({
      periodYear: plan.periodYear,
      periodMonth: plan.periodMonth,
      cumulativeProgress: plan.cumulativeProgress,
      deltaProgress: plan.cumulativeProgress.minus(previous)
    });
    previous = plan.cumulativeProgress;
  }
  return rows;
}
function calculateProgressCashInAmount(contractValue, dpPercentage, retentionPercentage, deltaProgress) {
  const value = roundMoney(contractValue, "contractValue");
  if (value.isNegative()) {
    throw new RangeError("Nilai contractValue tidak boleh negatif.");
  }
  const dp = resolvePercentage(dpPercentage, DEFAULT_CONTRACT_DP_PERCENTAGE, "dpPercentage");
  const retention = resolvePercentage(
    retentionPercentage,
    DEFAULT_CONTRACT_RETENTION_PERCENTAGE,
    "retentionPercentage"
  );
  if (dp.plus(retention).gt(HUNDRED)) {
    throw new RangeError("Total persentase DP dan Retensi tidak boleh melebihi 100%.");
  }
  const delta = roundPercent(assertPercentageRange(deltaProgress, "deltaProgress"));
  const ratio = delta.div(HUNDRED);
  const contractValueWithDp = value.mul(dp).div(HUNDRED);
  const netProgressRatio = HUNDRED.minus(dp).minus(retention).div(HUNDRED);
  const grossProgressAmount = roundMoney(value.mul(ratio), "grossProgressAmount");
  const dpRecoveryAmount = roundMoney(contractValueWithDp.mul(ratio), "dpRecoveryAmount");
  const netProgressAmount = roundMoney(
    value.mul(ratio).mul(netProgressRatio),
    "netProgressAmount"
  );
  const retentionAmount = grossProgressAmount.minus(dpRecoveryAmount).minus(netProgressAmount);
  return { grossProgressAmount, dpRecoveryAmount, retentionAmount, netProgressAmount };
}
function calculateProgressAmountMonths(contractValue, dpPercentage, retentionPercentage, deltas) {
  return deltas.map((delta) => ({
    periodYear: delta.periodYear,
    periodMonth: delta.periodMonth,
    cumulativeProgress: delta.cumulativeProgress,
    deltaProgress: delta.deltaProgress,
    ...calculateProgressCashInAmount(
      contractValue,
      dpPercentage,
      retentionPercentage,
      delta.deltaProgress
    )
  }));
}
function calculateContractCashIn(config) {
  if (!config.contractId) {
    throw new TypeError("contractId wajib diisi.");
  }
  const contractValue = roundMoney(config.contractValue, "contractValue");
  if (contractValue.isNegative()) {
    throw new RangeError("Nilai contractValue tidak boleh negatif.");
  }
  const dpPercentage = resolvePercentage(config.dpPercentage, DEFAULT_CONTRACT_DP_PERCENTAGE, "dpPercentage");
  const retentionPercentage = resolvePercentage(
    config.retentionPercentage,
    DEFAULT_CONTRACT_RETENTION_PERCENTAGE,
    "retentionPercentage"
  );
  if (dpPercentage.plus(retentionPercentage).gt(HUNDRED)) {
    throw new RangeError("Total persentase DP dan Retensi tidak boleh melebihi 100%.");
  }
  if (config.dpPaymentPeriod) {
    assertPeriod(config.dpPaymentPeriod, "dpPaymentPeriod");
  }
  const deltas = calculateProgressDeltas(config.progressPlans);
  const progressMonths = calculateProgressAmountMonths(
    contractValue,
    dpPercentage,
    retentionPercentage,
    deltas
  );
  const dpInitialTotal = roundMoney(
    contractValue.mul(dpPercentage).div(HUNDRED),
    "dpInitialTotal"
  );
  const monthMap = /* @__PURE__ */ new Map();
  const ensureMonth = (period) => {
    const key = periodKey(period);
    const existing = monthMap.get(key);
    if (existing) {
      return existing;
    }
    const created = {
      periodYear: period.periodYear,
      periodMonth: period.periodMonth,
      cumulativeProgress: null,
      deltaProgress: ZERO,
      grossProgressAmount: ZERO,
      dpRecoveryAmount: ZERO,
      retentionAmount: ZERO,
      netProgressAmount: ZERO,
      dpInitialAmount: ZERO,
      totalCashIn: ZERO
    };
    monthMap.set(key, created);
    return created;
  };
  for (const progressMonth of progressMonths) {
    const month = ensureMonth(progressMonth);
    month.cumulativeProgress = progressMonth.cumulativeProgress;
    month.deltaProgress = progressMonth.deltaProgress;
    month.grossProgressAmount = progressMonth.grossProgressAmount;
    month.dpRecoveryAmount = progressMonth.dpRecoveryAmount;
    month.retentionAmount = progressMonth.retentionAmount;
    month.netProgressAmount = progressMonth.netProgressAmount;
  }
  let pendingDpInitial = ZERO;
  if (dpInitialTotal.gt(0)) {
    if (config.dpPaymentPeriod) {
      const month = ensureMonth(config.dpPaymentPeriod);
      month.dpInitialAmount = month.dpInitialAmount.plus(dpInitialTotal);
    } else {
      pendingDpInitial = dpInitialTotal;
    }
  }
  const months = [...monthMap.values()].sort(comparePeriod).map((month) => ({
    ...month,
    totalCashIn: roundMoney(month.netProgressAmount.plus(month.dpInitialAmount))
  }));
  const totals = months.reduce(
    (accumulator, month) => ({
      totalGrossProgress: accumulator.totalGrossProgress.plus(month.grossProgressAmount),
      totalDpRecovery: accumulator.totalDpRecovery.plus(month.dpRecoveryAmount),
      totalRetention: accumulator.totalRetention.plus(month.retentionAmount),
      totalNetProgress: accumulator.totalNetProgress.plus(month.netProgressAmount),
      totalDpInitialScheduled: accumulator.totalDpInitialScheduled.plus(month.dpInitialAmount),
      totalCashIn: accumulator.totalCashIn.plus(month.totalCashIn)
    }),
    {
      totalGrossProgress: ZERO,
      totalDpRecovery: ZERO,
      totalRetention: ZERO,
      totalNetProgress: ZERO,
      totalDpInitialScheduled: ZERO,
      totalCashIn: ZERO
    }
  );
  return {
    contractId: config.contractId,
    contractName: config.contractName ?? null,
    contractValue,
    dpPercentage,
    retentionPercentage,
    dpInitialTotal,
    pendingDpInitial,
    months,
    totalGrossProgress: roundMoney(totals.totalGrossProgress),
    totalDpRecovery: roundMoney(totals.totalDpRecovery),
    totalRetention: roundMoney(totals.totalRetention),
    totalNetProgress: roundMoney(totals.totalNetProgress),
    totalDpInitialScheduled: roundMoney(totals.totalDpInitialScheduled),
    totalCashIn: roundMoney(totals.totalCashIn)
  };
}
function calculatePortfolioCashIn(contracts) {
  const results = contracts.map((contract) => calculateContractCashIn(contract));
  const monthMap = /* @__PURE__ */ new Map();
  for (const result of results) {
    for (const month of result.months) {
      const key = periodKey(month);
      let aggregate = monthMap.get(key);
      if (!aggregate) {
        aggregate = {
          periodYear: month.periodYear,
          periodMonth: month.periodMonth,
          totalCashIn: ZERO,
          dpInitialAmount: ZERO,
          grossProgressAmount: ZERO,
          dpRecoveryAmount: ZERO,
          retentionAmount: ZERO,
          netProgressAmount: ZERO,
          contracts: []
        };
        monthMap.set(key, aggregate);
      }
      aggregate.totalCashIn = aggregate.totalCashIn.plus(month.totalCashIn);
      aggregate.dpInitialAmount = aggregate.dpInitialAmount.plus(month.dpInitialAmount);
      aggregate.grossProgressAmount = aggregate.grossProgressAmount.plus(month.grossProgressAmount);
      aggregate.dpRecoveryAmount = aggregate.dpRecoveryAmount.plus(month.dpRecoveryAmount);
      aggregate.retentionAmount = aggregate.retentionAmount.plus(month.retentionAmount);
      aggregate.netProgressAmount = aggregate.netProgressAmount.plus(month.netProgressAmount);
      if (month.totalCashIn.gt(0)) {
        aggregate.contracts.push({
          contractId: result.contractId,
          contractName: result.contractName,
          totalCashIn: month.totalCashIn
        });
      }
    }
  }
  const months = [...monthMap.values()].sort(comparePeriod).map((month) => ({
    ...month,
    totalCashIn: roundMoney(month.totalCashIn),
    dpInitialAmount: roundMoney(month.dpInitialAmount),
    grossProgressAmount: roundMoney(month.grossProgressAmount),
    dpRecoveryAmount: roundMoney(month.dpRecoveryAmount),
    retentionAmount: roundMoney(month.retentionAmount),
    netProgressAmount: roundMoney(month.netProgressAmount)
  }));
  const sum = (selector) => roundMoney(months.reduce((total, month) => total.plus(selector(month)), ZERO));
  const totalPendingDpInitial = roundMoney(
    results.reduce((total, result) => total.plus(result.pendingDpInitial), ZERO)
  );
  return {
    contracts: results,
    months,
    totalCashIn: sum((month) => month.totalCashIn),
    totalDpInitial: sum((month) => month.dpInitialAmount),
    totalDpRecovery: sum((month) => month.dpRecoveryAmount),
    totalRetention: sum((month) => month.retentionAmount),
    totalNetProgress: sum((month) => month.netProgressAmount),
    totalPendingDpInitial
  };
}
function toCashInPeriodAmounts(result) {
  return result.months.map((month) => ({
    periodYear: month.periodYear,
    periodMonth: month.periodMonth,
    amount: toDecimal(month.totalCashIn)
  }));
}

// src/lib/core/engine/liquidityEngine.ts
function aggregatePeriodAmounts(rows) {
  const map = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = periodKey(row);
    const amount = roundMoney(row.amount, `amount ${key}`);
    map.set(key, (map.get(key) ?? ZERO).plus(amount));
  }
  for (const [key, amount] of map) {
    map.set(key, roundMoney(amount));
  }
  return map;
}
function calculateLiquidityMatrix(input) {
  const openingBalance = roundMoney(input.openingBalance ?? 0, "openingBalance");
  const cashInMap = aggregatePeriodAmounts(input.cashIn);
  const cashOutMap = aggregatePeriodAmounts(input.cashOut);
  const periods = /* @__PURE__ */ new Map();
  for (const row of [...input.cashIn, ...input.cashOut]) {
    periods.set(periodKey(row), {
      periodYear: row.periodYear,
      periodMonth: row.periodMonth
    });
  }
  const sortedPeriods = [...periods.values()].sort(comparePeriod);
  const filledPeriods = [];
  if (sortedPeriods.length > 0) {
    const first = sortedPeriods[0];
    const last = sortedPeriods[sortedPeriods.length - 1];
    const lastIndex = last.periodYear * 12 + last.periodMonth;
    for (let index = first.periodYear * 12 + first.periodMonth; index <= lastIndex; index += 1) {
      filledPeriods.push({
        periodYear: Math.floor((index - 1) / 12),
        periodMonth: (index - 1) % 12 + 1
      });
    }
  }
  let runningBalance = openingBalance;
  let totalCashIn = ZERO;
  let totalCashOut = ZERO;
  let totalNettCashFlow = ZERO;
  const deficitPeriods = [];
  const negativeNettPeriods = [];
  const months = filledPeriods.map((period) => {
    const key = periodKey(period);
    const cashIn = cashInMap.get(key) ?? ZERO;
    const cashOut = cashOutMap.get(key) ?? ZERO;
    const nettCashFlow = roundMoney(cashIn.minus(cashOut));
    const monthOpening = roundMoney(runningBalance);
    runningBalance = roundMoney(runningBalance.plus(nettCashFlow));
    totalCashIn = totalCashIn.plus(cashIn);
    totalCashOut = totalCashOut.plus(cashOut);
    totalNettCashFlow = totalNettCashFlow.plus(nettCashFlow);
    const row = {
      ...period,
      openingBalance: monthOpening,
      totalCashIn: cashIn,
      totalCashOut: cashOut,
      nettCashFlow,
      cumulativeCashBalance: roundMoney(runningBalance),
      hasNegativeNett: nettCashFlow.isNegative(),
      isCumulativeDeficit: runningBalance.isNegative()
    };
    if (row.isCumulativeDeficit) {
      deficitPeriods.push({ periodYear: period.periodYear, periodMonth: period.periodMonth });
    }
    if (row.hasNegativeNett) {
      negativeNettPeriods.push({ periodYear: period.periodYear, periodMonth: period.periodMonth });
    }
    return row;
  });
  const closingCashBalance = roundMoney(runningBalance);
  const hasDeficitAlert = openingBalance.isNegative() || deficitPeriods.length > 0;
  return {
    months,
    openingBalance,
    totalCashIn: roundMoney(totalCashIn),
    totalCashOut: roundMoney(totalCashOut),
    totalNettCashFlow: roundMoney(totalNettCashFlow),
    closingCashBalance,
    hasDeficitAlert,
    hasNegativeNettMonth: negativeNettPeriods.length > 0,
    firstDeficitPeriod: deficitPeriods[0] ?? null,
    deficitPeriods,
    negativeNettPeriods
  };
}
function reconcileCashOut(input) {
  const poValue = roundMoney(input.poValue, "poValue");
  if (poValue.isNegative()) {
    throw new RangeError("Nilai poValue tidak boleh negatif.");
  }
  const distributedTotal = roundMoney(
    input.schedules.reduce((total, schedule) => total.plus(toDecimal(schedule.amount)), ZERO),
    "distributedTotal"
  );
  const variance = roundMoney(distributedTotal.minus(poValue));
  return {
    purchaseOrderItemId: input.purchaseOrderItemId ?? null,
    poValue,
    distributedTotal,
    variance,
    isBalanced: variance.isZero(),
    scheduleCount: input.schedules.length
  };
}
function reconcileCashOutBatch(items) {
  const results = items.map((item) => reconcileCashOut(item));
  const unbalanced = results.filter((result) => !result.isBalanced);
  return {
    items: results,
    totalPoValue: roundMoney(results.reduce((total, result) => total.plus(result.poValue), ZERO)),
    totalDistributed: roundMoney(results.reduce((total, result) => total.plus(result.distributedTotal), ZERO)),
    totalVariance: roundMoney(results.reduce((total, result) => total.plus(result.variance), ZERO)),
    isBalanced: unbalanced.length === 0,
    unbalancedCount: unbalanced.length,
    unbalancedItemIds: unbalanced.map((result) => result.purchaseOrderItemId).filter((id) => id !== null)
  };
}

// src/lib/core/engine/paymentTerms.ts
var import_decimal6 = __toESM(require("decimal.js"), 1);

// src/lib/core/engine/financePo.ts
var import_decimal8 = __toESM(require("decimal.js"), 1);
var import_date_fns3 = require("date-fns");

// src/lib/core/engine/cashFlowChart.ts
var import_decimal9 = __toESM(require("decimal.js"), 1);

// src/lib/core/engine/portfolioCashFlow.ts
var import_decimal11 = require("decimal.js");

// src/lib/core/engine/progressComparison.ts
var import_decimal13 = __toESM(require("decimal.js"), 1);

// src/lib/core/engine/billingMatrix.ts
var import_decimal15 = __toESM(require("decimal.js"), 1);

// src/lib/core/engine/billingKpi.ts
var import_decimal17 = __toESM(require("decimal.js"), 1);
var import_date_fns4 = require("date-fns");

// src/lib/core/engine/financeBilling.ts
var import_decimal19 = __toESM(require("decimal.js"), 1);
var import_date_fns5 = require("date-fns");

// src/lib/core/engine/projectDirectionSummary.ts
var import_decimal21 = require("decimal.js");

// prisma/seed.ts
var prisma = new import_client.PrismaClient();
var DEMO_PASSWORD = process.env.DEMO_ACCOUNT_PASSWORD?.trim() || "f2m12345";
var BCRYPT_COST = resolveBcryptCost();
var PROJECT_CODE = "F2M-FMR-001";
var ADMIN_USERNAME = process.env.ADMIN_USERNAME?.trim() || "admin";
var ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim() || "admin@f2m.co.id";
var ADMIN_NAME = process.env.ADMIN_NAME?.trim() || "Administrator Sistem";
function resolveBcryptCost() {
  const raw = process.env.BCRYPT_COST?.trim();
  const parsed = raw === void 0 || raw === "" ? Number.NaN : Number.parseInt(raw, 10);
  return Number.isInteger(parsed) && parsed >= 8 && parsed <= 15 ? parsed : 10;
}
var DEMO_USERS = [
  { username: "admin", email: "admin@f2m.co.id", name: "Administrator Sistem", role: "ADMIN" },
  { username: "direksi", email: "direksi@f2m.co.id", name: "Direksi F2M", role: "DIREKSI" },
  { username: "pic", email: "pic@f2m.co.id", name: "PIC Proyek", role: "PIC_PROYEK" },
  { username: "pm", email: "pm@f2m.co.id", name: "PM Proyek", role: "PM_PROYEK" },
  { username: "purchasing", email: "purchasing@f2m.co.id", name: "Staf Purchasing", role: "PURCHASING" },
  { username: "keuangan", email: "keuangan@f2m.co.id", name: "Staf Keuangan", role: "KEUANGAN" }
];
var DIVISIONS = [
  { code: "A", name: "PEKERJAAN HVAC", sortOrder: 1 },
  { code: "B", name: "PEKERJAAN MEKANIKAL", sortOrder: 2 },
  { code: "C", name: "PEKERJAAN ELEKTRIKAL", sortOrder: 3 },
  { code: "D", name: "PEKERJAAN ELEKTRONIK", sortOrder: 4 },
  { code: "E", name: "PEKERJAAN LAIN-LAIN", sortOrder: 5 }
];
var CONTRACTS = [
  {
    type: "UTAMA",
    name: "Kontrak Utama",
    contractValue: "68376899600.00",
    dpPercentage: "20.00",
    retentionPercentage: "5.00",
    dpPaymentYear: 2026,
    dpPaymentMonth: 4,
    signedDate: "2026-03-30",
    sortOrder: 0
  },
  {
    type: "ADDENDUM",
    name: "Addendum I",
    contractValue: "14600000000.00",
    dpPercentage: "20.00",
    retentionPercentage: "5.00",
    dpPaymentYear: 2026,
    dpPaymentMonth: 9,
    signedDate: "2026-09-01",
    sortOrder: 1
  }
];
var BUDGET_ITEMS = [
  {
    divisionCode: "A",
    itemCode: "A-01",
    description: "Mobilisasi & Persiapan Lahan",
    specification: "Mobilisasi alat berat, direksi keet, pagar proyek",
    pbBudgetValue: "850000000.00",
    pnValue: "860000000.00",
    sortOrder: 1,
    purchaseOrders: [
      {
        poNumber: "PO/FMR/2026/001",
        isForecast: false,
        brand: "Lokal",
        supplierName: "PT. Mitra Konstruksi Papua",
        poValue: "845500000.00",
        dpPercentage: "20.00",
        mosTargetDate: "2026-06-15"
      }
    ]
  },
  {
    divisionCode: "B",
    itemCode: "B-01",
    description: "Besi Beton Ulir D13",
    specification: "BJTS 420B, panjang 12 m",
    pbBudgetValue: "1200000000.00",
    pnValue: "1250000000.00",
    sortOrder: 1,
    purchaseOrders: [
      {
        poNumber: "PO/FMR/2026/011",
        isForecast: false,
        brand: "Krakatau Steel",
        supplierName: "PT. Baja Nusantara",
        poValue: "750000000.00",
        dpPercentage: "20.00",
        mosTargetDate: "2026-07-20"
      },
      {
        poNumber: "PO/FMR/2026/012",
        isForecast: false,
        brand: "Gunung Garuda",
        supplierName: "CV. Sumber Logam",
        poValue: "450000000.00",
        dpPercentage: "15.00",
        mosTargetDate: "2026-08-05"
      }
    ]
  },
  {
    divisionCode: "C",
    itemCode: "C-01",
    description: "Kusen Aluminium & Kaca Tempered",
    specification: "Profil Alexindo 4 inci, kaca tempered 8 mm",
    pbBudgetValue: "1300000000.00",
    pnValue: "1350000000.00",
    sortOrder: 1,
    purchaseOrders: [
      {
        poNumber: null,
        isForecast: true,
        brand: "Alexindo",
        supplierName: "PT. Kaca Prima",
        poValue: "1234567890.00",
        dpPercentage: "20.00",
        mosTargetDate: "2026-11-10"
      }
    ]
  },
  {
    divisionCode: "D",
    itemCode: "D-01",
    description: "Unit AC Cassette 5 PK",
    specification: "Inverter R410A termasuk instalasi & commissioning",
    pbBudgetValue: "5000000000.00",
    pnValue: "5200000000.00",
    sortOrder: 1,
    purchaseOrders: [
      {
        poNumber: null,
        isForecast: true,
        brand: "Daikin",
        supplierName: "PT. Dingin Sejahtera",
        poValue: "4475852120.00",
        dpPercentage: "30.00",
        mosTargetDate: "2027-02-15"
      }
    ]
  },
  {
    divisionCode: "E",
    itemCode: "E-01",
    description: "Equipment Fire Alarm",
    specification: "Addressable fire alarm system + aksesori",
    pbBudgetValue: "900000000.00",
    pnValue: "950000000.00",
    sortOrder: 1,
    purchaseOrders: [
      {
        poNumber: "PO/FMR/2026/021",
        isForecast: false,
        brand: "Honeywell",
        supplierName: "PT. Proteksi Api",
        poValue: "756881000.00",
        dpPercentage: "20.00",
        mosTargetDate: "2027-04-10"
      }
    ]
  }
];
var PROGRESS_PLANS = {
  "Kontrak Utama": [
    { year: 2026, month: 5, cumulative: "5.0000" },
    { year: 2026, month: 6, cumulative: "10.0000" },
    { year: 2026, month: 7, cumulative: "16.0000" },
    { year: 2026, month: 8, cumulative: "23.0000" },
    { year: 2026, month: 9, cumulative: "31.0000" },
    { year: 2026, month: 10, cumulative: "39.0000" },
    { year: 2026, month: 11, cumulative: "47.0000" },
    { year: 2026, month: 12, cumulative: "55.0000" },
    { year: 2027, month: 1, cumulative: "62.0000" },
    { year: 2027, month: 2, cumulative: "69.0000" },
    { year: 2027, month: 3, cumulative: "76.0000" },
    { year: 2027, month: 4, cumulative: "83.0000" },
    { year: 2027, month: 5, cumulative: "89.0000" },
    { year: 2027, month: 6, cumulative: "94.0000" },
    { year: 2027, month: 7, cumulative: "97.0000" },
    { year: 2027, month: 8, cumulative: "99.0000" },
    { year: 2027, month: 9, cumulative: "100.0000" }
  ],
  "Addendum I": [
    { year: 2026, month: 10, cumulative: "5.0000" },
    { year: 2026, month: 11, cumulative: "12.0000" },
    { year: 2026, month: 12, cumulative: "20.0000" },
    { year: 2027, month: 1, cumulative: "28.0000" },
    { year: 2027, month: 2, cumulative: "37.0000" },
    { year: 2027, month: 3, cumulative: "46.0000" },
    { year: 2027, month: 4, cumulative: "55.0000" },
    { year: 2027, month: 5, cumulative: "64.0000" },
    { year: 2027, month: 6, cumulative: "72.0000" },
    { year: 2027, month: 7, cumulative: "80.0000" },
    { year: 2027, month: 8, cumulative: "87.0000" },
    { year: 2027, month: 9, cumulative: "93.0000" },
    { year: 2027, month: 10, cumulative: "97.0000" },
    { year: 2027, month: 11, cumulative: "100.0000" }
  ]
};
function dateOnly(value) {
  return /* @__PURE__ */ new Date(`${value}T00:00:00.000Z`);
}
function optionalDateOnly(value) {
  return value === null ? null : dateOnly(value);
}
async function seedProductionAdmin() {
  const plainPassword = process.env.ADMIN_PASSWORD ?? process.env.DEMO_ACCOUNT_PASSWORD ?? "";
  if (plainPassword.length < 8) {
    throw new Error(
      "ADMIN_PASSWORD wajib diisi minimal 8 karakter pada NODE_ENV=production (atau gunakan DEMO_ACCOUNT_PASSWORD)."
    );
  }
  const passwordHash = await (0, import_bcryptjs.hash)(plainPassword, BCRYPT_COST);
  const resetPassword = process.env.ADMIN_RESET_PASSWORD?.trim().toLowerCase() === "true";
  const admin = await prisma.user.upsert({
    where: { username: ADMIN_USERNAME },
    create: {
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      passwordHash,
      role: "ADMIN",
      isActive: true
    },
    update: {
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      role: "ADMIN",
      isActive: true,
      ...resetPassword ? { passwordHash } : {}
    }
  });
  console.log("Seeder produksi selesai.");
  console.log(`Akun admin : ${admin.username} (${admin.email ?? "tanpa email"})`);
  console.log(
    resetPassword ? "Password admin diperbarui dari ADMIN_PASSWORD (ADMIN_RESET_PASSWORD=true)." : "Password admin tidak diubah (set ADMIN_RESET_PASSWORD=true untuk memaksa pembaruan)."
  );
}
async function main() {
  if (process.env.NODE_ENV === "production") {
    await seedProductionAdmin();
    return;
  }
  console.log("Mulai seeder demo Gelombang 2 \u2014 F2M Schedule MOS & Cash Flow");
  console.log("-----------------------------------------------------------");
  const passwordHash = await (0, import_bcryptjs.hash)(DEMO_PASSWORD, BCRYPT_COST);
  const seeded = await prisma.$transaction(
    async (tx) => {
      const users = /* @__PURE__ */ new Map();
      for (const demoUser of DEMO_USERS) {
        const user = await tx.user.upsert({
          where: { username: demoUser.username },
          create: {
            username: demoUser.username,
            email: demoUser.email,
            name: demoUser.name,
            passwordHash,
            role: demoUser.role,
            isActive: true
          },
          update: {
            email: demoUser.email,
            name: demoUser.name,
            passwordHash,
            role: demoUser.role,
            isActive: true
          }
        });
        users.set(demoUser.username, user.id);
      }
      if (!await (0, import_bcryptjs.compare)(DEMO_PASSWORD, passwordHash)) {
        throw new Error("Hash password demo tidak konsisten.");
      }
      const project2 = await tx.project.upsert({
        where: { code: PROJECT_CODE },
        create: {
          code: PROJECT_CODE,
          name: "Fairfield Merauke - Sampel",
          location: "Merauke, Papua Selatan",
          ownerName: "PT. Alkonusa Teknik Inti",
          status: "AKTIF",
          startDate: dateOnly("2026-01-05"),
          cashFlowStartYear: 2026,
          cashFlowStartMonth: 1,
          cashFlowEndYear: 2027,
          cashFlowEndMonth: 12
        },
        update: {
          name: "Fairfield Merauke - Sampel",
          location: "Merauke, Papua Selatan",
          ownerName: "PT. Alkonusa Teknik Inti",
          status: "AKTIF",
          startDate: dateOnly("2026-01-05"),
          cashFlowStartYear: 2026,
          cashFlowStartMonth: 1,
          cashFlowEndYear: 2027,
          cashFlowEndMonth: 12
        }
      });
      const divisions = /* @__PURE__ */ new Map();
      for (const division of DIVISIONS) {
        const created = await tx.division.upsert({
          where: { projectId_code: { projectId: project2.id, code: division.code } },
          create: {
            projectId: project2.id,
            code: division.code,
            name: division.name,
            sortOrder: division.sortOrder
          },
          update: { name: division.name, sortOrder: division.sortOrder }
        });
        divisions.set(division.code, created.id);
      }
      const contracts = /* @__PURE__ */ new Map();
      for (const contract of CONTRACTS) {
        const created = await tx.contract.upsert({
          where: {
            projectId_type_name: {
              projectId: project2.id,
              type: contract.type,
              name: contract.name
            }
          },
          create: {
            projectId: project2.id,
            type: contract.type,
            name: contract.name,
            contractValue: contract.contractValue,
            dpPercentage: contract.dpPercentage,
            retentionPercentage: contract.retentionPercentage,
            dpPaymentYear: contract.dpPaymentYear,
            dpPaymentMonth: contract.dpPaymentMonth,
            signedDate: dateOnly(contract.signedDate),
            sortOrder: contract.sortOrder
          },
          update: {
            contractValue: contract.contractValue,
            dpPercentage: contract.dpPercentage,
            retentionPercentage: contract.retentionPercentage,
            dpPaymentYear: contract.dpPaymentYear,
            dpPaymentMonth: contract.dpPaymentMonth,
            signedDate: dateOnly(contract.signedDate),
            sortOrder: contract.sortOrder
          }
        });
        contracts.set(contract.name, created.id);
      }
      for (const username of ["pic", "purchasing", "keuangan"]) {
        const userId = users.get(username);
        const demoUser = DEMO_USERS.find((candidate) => candidate.username === username);
        if (!userId || !demoUser) {
          throw new Error(`Pengguna demo ${username} gagal dibuat.`);
        }
        await tx.projectMember.upsert({
          where: { projectId_userId: { projectId: project2.id, userId } },
          create: { projectId: project2.id, userId, projectRole: demoUser.role },
          update: { projectRole: demoUser.role }
        });
      }
      await tx.notification.deleteMany({ where: { projectId: project2.id } });
      await tx.periodSnapshot.deleteMany({ where: { projectId: project2.id } });
      await tx.periodReopen.deleteMany({ where: { projectId: project2.id } });
      await tx.contractBilling.deleteMany({
        where: { contract: { projectId: project2.id } }
      });
      await tx.monthlyProgressRealization.deleteMany({
        where: { contract: { projectId: project2.id } }
      });
      await tx.purchaseOrderItem.deleteMany({
        where: { budgetItem: { projectId: project2.id } }
      });
      await tx.monthlyProgressPlan.deleteMany({
        where: { contract: { projectId: project2.id } }
      });
      let scheduleCount = 0;
      const purchaseOrderIds = [];
      for (const item of BUDGET_ITEMS) {
        const divisionId = divisions.get(item.divisionCode);
        if (!divisionId) {
          throw new Error(`Divisi ${item.divisionCode} tidak ditemukan.`);
        }
        const budgetItem = await tx.materialBudgetItem.upsert({
          where: { projectId_itemCode: { projectId: project2.id, itemCode: item.itemCode } },
          create: {
            projectId: project2.id,
            divisionId,
            itemCode: item.itemCode,
            description: item.description,
            specification: item.specification,
            pbBudgetValue: item.pbBudgetValue,
            pnValue: item.pnValue,
            sortOrder: item.sortOrder
          },
          update: {
            divisionId,
            description: item.description,
            specification: item.specification,
            pbBudgetValue: item.pbBudgetValue,
            pnValue: item.pnValue,
            sortOrder: item.sortOrder
          }
        });
        for (const order of item.purchaseOrders) {
          const purchaseOrder = await tx.purchaseOrderItem.create({
            data: {
              budgetItemId: budgetItem.id,
              poNumber: order.poNumber,
              isForecast: order.isForecast,
              brand: order.brand,
              supplierName: order.supplierName,
              poValue: order.poValue,
              mosTargetDate: optionalDateOnly(order.mosTargetDate)
            }
          });
          purchaseOrderIds.push(purchaseOrder.id);
          const poValue = new import_decimal23.default(order.poValue);
          const dpPercent = new import_decimal23.default(order.dpPercentage);
          const dpAmount = poValue.mul(dpPercent).div(100).toDecimalPlaces(2);
          const settlementAmount = poValue.minus(dpAmount);
          const baseDate = optionalDateOnly(order.mosTargetDate) ?? dateOnly("2026-06-30");
          const terms = [];
          if (dpAmount.gt(0)) {
            terms.push({
              label: "DP",
              percentage: dpPercent.toFixed(4),
              amount: dpAmount.toFixed(2),
              plannedDate: baseDate
            });
          }
          if (settlementAmount.gt(0)) {
            terms.push({
              label: "Pelunasan",
              percentage: new import_decimal23.default(100).minus(dpPercent).toFixed(4),
              amount: settlementAmount.toFixed(2),
              plannedDate: (0, import_date_fns6.addDays)(baseDate, 30)
            });
          }
          if (terms.length === 0) {
            throw new Error(`PO ${order.poNumber ?? item.itemCode} tidak memiliki termin.`);
          }
          await tx.poPaymentTerm.createMany({
            data: terms.map((term, index) => ({
              purchaseOrderItemId: purchaseOrder.id,
              sortOrder: index,
              label: term.label,
              percentage: term.percentage,
              amount: term.amount,
              plannedDate: term.plannedDate,
              paymentMethod: "TRANSFER",
              status: "BELUM_BAYAR"
            }))
          });
          scheduleCount += terms.length;
        }
      }
      let progressCount = 0;
      for (const [contractName, plans] of Object.entries(PROGRESS_PLANS)) {
        const contractId = contracts.get(contractName);
        if (!contractId) {
          throw new Error(`Kontrak ${contractName} tidak ditemukan.`);
        }
        const normalized = plans.map((plan) => ({
          periodYear: plan.year,
          periodMonth: plan.month,
          cumulativeProgress: plan.cumulative
        }));
        calculateProgressDeltas(normalized);
        await tx.monthlyProgressPlan.createMany({
          data: normalized.map((plan) => ({ contractId, ...plan }))
        });
        progressCount += normalized.length;
      }
      const orders = await tx.purchaseOrderItem.findMany({
        where: { budgetItem: { projectId: project2.id } },
        include: { paymentTerms: true }
      });
      const reconciliation = reconcileCashOutBatch(
        orders.map((order) => ({
          purchaseOrderItemId: order.id,
          poValue: order.poValue.toString(),
          schedules: order.paymentTerms.map((term) => ({
            amount: term.amount.toString()
          }))
        }))
      );
      if (!reconciliation.isBalanced) {
        throw new Error(
          `Rekonsiliasi demo gagal: ${reconciliation.unbalancedCount} item memiliki CQ \u2260 0 (total variance ${reconciliation.totalVariance.toFixed(2)}).`
        );
      }
      return {
        projectId: project2.id,
        userCount: users.size,
        divisionCount: divisions.size,
        contractCount: contracts.size,
        budgetItemCount: BUDGET_ITEMS.length,
        purchaseOrderCount: orders.length,
        scheduleCount,
        progressCount,
        reconciliation
      };
    },
    { maxWait: 15e3, timeout: 6e4 }
  );
  const project = await prisma.project.findUniqueOrThrow({
    where: { id: seeded.projectId },
    include: {
      contracts: { include: { progressPlans: true } },
      budgetItems: { include: { purchaseOrders: { include: { paymentTerms: true } } } }
    }
  });
  const contractsForEngine = project.contracts.map((contract) => ({
    contractId: contract.id,
    contractName: contract.name,
    contractValue: contract.contractValue.toString(),
    dpPercentage: contract.dpPercentage.toString(),
    retentionPercentage: contract.retentionPercentage.toString(),
    dpPaymentPeriod: contract.dpPaymentYear !== null && contract.dpPaymentMonth !== null ? { periodYear: contract.dpPaymentYear, periodMonth: contract.dpPaymentMonth } : null,
    progressPlans: contract.progressPlans.map((plan) => ({
      periodYear: plan.periodYear,
      periodMonth: plan.periodMonth,
      cumulativeProgress: plan.cumulativeProgress.toString()
    }))
  }));
  const cashIn = calculatePortfolioCashIn(contractsForEngine);
  const cashOutRows = project.budgetItems.flatMap(
    (item) => item.purchaseOrders.flatMap(
      (order) => order.paymentTerms.flatMap((term) => {
        if (!term.plannedDate) {
          return [];
        }
        const period = periodFromDate(term.plannedDate);
        return [
          {
            periodYear: period.periodYear,
            periodMonth: period.periodMonth,
            amount: term.amount.toString()
          }
        ];
      })
    )
  );
  const boundaries = [
    { periodYear: project.cashFlowStartYear, periodMonth: project.cashFlowStartMonth, amount: "0.00" },
    { periodYear: project.cashFlowEndYear, periodMonth: project.cashFlowEndMonth, amount: "0.00" }
  ];
  const liquidity = calculateLiquidityMatrix({
    cashIn: [
      ...toCashInPeriodAmounts(cashIn).map((row) => ({
        periodYear: row.periodYear,
        periodMonth: row.periodMonth,
        amount: row.amount.toFixed(2)
      })),
      ...boundaries
    ],
    cashOut: [...cashOutRows, ...boundaries],
    openingBalance: "0.00"
  });
  const totalPb = project.budgetItems.reduce(
    (total, item) => total.plus(item.pbBudgetValue.toString()),
    new import_decimal23.default(0)
  );
  const totalPo = project.budgetItems.reduce(
    (total, item) => total.plus(
      item.purchaseOrders.reduce(
        (subtotal, order) => subtotal.plus(order.poValue.toString()),
        new import_decimal23.default(0)
      )
    ),
    new import_decimal23.default(0)
  );
  console.log(
    `Akun demo           : ${seeded.userCount} (${DEMO_USERS.map((user) => user.username).join(", ")}) \u2014 password: ${DEMO_PASSWORD}`
  );
  console.log(`Proyek              : ${project.code} \u2014 ${project.name}`);
  console.log(`Divisi              : ${seeded.divisionCount}`);
  console.log(`Kontrak             : ${seeded.contractCount}`);
  console.log(`Item anggaran (PB)  : ${seeded.budgetItemCount}`);
  console.log(`Item PO             : ${seeded.purchaseOrderCount}`);
  console.log(`Jadwal cash out     : ${seeded.scheduleCount}`);
  console.log(`Baris progres       : ${seeded.progressCount}`);
  console.log(`Total PB            : Rp ${totalPb.toFixed(2)}`);
  console.log(`Total PO            : Rp ${totalPo.toFixed(2)}`);
  console.log(`Variance PB - PO    : Rp ${totalPb.minus(totalPo).toFixed(2)}`);
  console.log(`Total Cash In       : Rp ${cashIn.totalCashIn.toFixed(2)}`);
  console.log(`Total Cash Out      : Rp ${liquidity.totalCashOut.toFixed(2)}`);
  console.log(`Saldo kas akhir     : Rp ${liquidity.closingCashBalance.toFixed(2)}`);
  console.log(
    `Rekonsiliasi CQ     : ${seeded.reconciliation.isBalanced ? "SEIMBANG (0)" : `TIDAK SEIMBANG (${seeded.reconciliation.totalVariance.toFixed(2)})`}`
  );
  console.log("-----------------------------------------------------------");
  console.log("Seeder selesai. Login demo siap digunakan.");
}
main().catch((error) => {
  console.error("Seeder gagal:", error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
