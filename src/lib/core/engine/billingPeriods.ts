import Decimal from 'decimal.js';

import { comparePeriod, periodKey, type Period } from './period';
import { ZERO, type NumericInput } from './decimal';

export interface RealizationRowLike {
  periodYear: number;
  periodMonth: number;
  cumulativeProgress: NumericInput;
}

export interface BillingRowLike {
  periodYear: number;
  periodMonth: number;
  billedProgressPct?: NumericInput | null;
}

export interface BillingPeriodOption {
  periodYear: number;
  periodMonth: number;
  /** Progress kumulatif realisasi pada periode ini (%). */
  cumulativeProgressPct: string;
  /** Delta progress realisasi periode ini (%), yaitu hak tagih periode. */
  periodProgressPct: string;
  /** Total persentase yang sudah ditagih pada periode ini (%). */
  alreadyBilledPct: string;
  /** Sisa persentase yang masih bisa ditagih (%). */
  remainingProgressPct: string;
  available: boolean;
  unavailableReason?: 'ALREADY_BILLED' | 'CLOSED' | 'OUT_OF_RANGE' | 'NO_PROGRESS';
}

function toDecimal(value: NumericInput | null | undefined): Decimal {
  if (value === null || value === undefined || value === '') return ZERO;
  try {
    const d = new Decimal(value);
    return d.isFinite() ? d : ZERO;
  } catch {
    return ZERO;
  }
}

function pct(value: Decimal): string {
  return value.toFixed(2);
}

/**
 * Menghitung opsi periode tagihan dari realisasi progres kumulatif.
 *
 * Aturan:
 * - Sumber periode adalah data realisasi (bukan rencana).
 * - Progress periode = kumulatif periode ini - kumulatif realisasi sebelumnya.
 * - Sisa tagih = progress periode - total billedProgressPct yang sudah tercatat.
 * - Periode tersedia hanya bila masih ada sisa, tidak ditutup, dan dalam rentang.
 */
export function buildBillingPeriodOptions(args: {
  realizations: readonly RealizationRowLike[];
  billings: readonly BillingRowLike[];
  closedPeriodKeys?: ReadonlySet<string>;
  rangeStart?: Period | null;
  rangeEnd?: Period | null;
}): BillingPeriodOption[] {
  const { realizations, billings, closedPeriodKeys, rangeStart, rangeEnd } = args;

  const normalized = realizations
    .map((row) => ({
      periodYear: row.periodYear,
      periodMonth: row.periodMonth,
      cumulativeProgress: toDecimal(row.cumulativeProgress),
    }))
    .sort(comparePeriod);

  // Total billed per period (sum of billedProgressPct).
  const billedByPeriod = new Map<string, Decimal>();
  for (const b of billings) {
    const key = periodKey({ periodYear: b.periodYear, periodMonth: b.periodMonth });
    const prev = billedByPeriod.get(key) ?? ZERO;
    billedByPeriod.set(key, prev.plus(toDecimal(b.billedProgressPct)));
  }

  const options: BillingPeriodOption[] = [];
  let previousCumulative = ZERO;

  for (const row of normalized) {
    const cumulative = row.cumulativeProgress;
    const delta = Decimal.max(cumulative.minus(previousCumulative), ZERO);
    previousCumulative = Decimal.max(previousCumulative, cumulative);

    const key = periodKey({ periodYear: row.periodYear, periodMonth: row.periodMonth });
    const alreadyBilled = billedByPeriod.get(key) ?? ZERO;
    const remaining = Decimal.max(delta.minus(alreadyBilled), ZERO);

    let unavailableReason: BillingPeriodOption['unavailableReason'];
    if (delta.lte(0)) {
      unavailableReason = 'NO_PROGRESS';
    } else if (remaining.lte(0)) {
      unavailableReason = 'ALREADY_BILLED';
    } else if (closedPeriodKeys?.has(key)) {
      unavailableReason = 'CLOSED';
    } else if (rangeStart && comparePeriod(row, rangeStart) < 0) {
      unavailableReason = 'OUT_OF_RANGE';
    } else if (rangeEnd && comparePeriod(row, rangeEnd) > 0) {
      unavailableReason = 'OUT_OF_RANGE';
    }

    options.push({
      periodYear: row.periodYear,
      periodMonth: row.periodMonth,
      cumulativeProgressPct: pct(cumulative),
      periodProgressPct: pct(delta),
      alreadyBilledPct: pct(alreadyBilled),
      remainingProgressPct: pct(remaining),
      available: unavailableReason === undefined,
      ...(unavailableReason ? { unavailableReason } : {}),
    });
  }

  return options;
}

/**
 * Mendapatkan satu opsi periode dari daftar opsi yang sudah dihitung.
 * Mengembalikan null bila periode tidak ada di sumber realisasi.
 */
export function findBillingPeriodOption(
  options: readonly BillingPeriodOption[],
  period: Period,
): BillingPeriodOption | null {
  return (
    options.find(
      (o) => o.periodYear === period.periodYear && o.periodMonth === period.periodMonth,
    ) ?? null
  );
}
