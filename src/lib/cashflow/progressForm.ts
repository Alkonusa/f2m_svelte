export type ProgressMode = 'plan' | 'realization';

export interface CashFlowMonth {
	periodYear: number;
	periodMonth: number;
}

export interface ClosedPeriod {
	periodYear: number;
	periodMonth: number;
}

export interface ContractMonthLike {
	periodYear: number;
	periodMonth: number;
	cumulativeProgress?: string | number | null;
	realizationProgress?: string | number | null;
	[key: string]: unknown;
}

export interface ContractLike {
	contractId: string;
	contractName: string;
	months?: ContractMonthLike[] | null;
	[key: string]: unknown;
}

export interface ProgressValidationResult {
	value: string | null;
	error?: string;
}

const PROGRESS_RE = /^\d{1,3}(\.\d{1,4})?$/u;

export const periodKey = (year: number, month: number): string => `${year}-${month}`;

export const cellKey = (contractId: string, year: number, month: number): string =>
	`${contractId}|${periodKey(year, month)}`;

export function monthIndex(months: CashFlowMonth[]): Map<string, CashFlowMonth> {
	const map = new Map<string, CashFlowMonth>();
	for (const month of months) {
		map.set(periodKey(month.periodYear, month.periodMonth), month);
	}
	return map;
}

export function contractMonthIndex(contract: ContractLike): Map<string, ContractMonthLike> {
	const map = new Map<string, ContractMonthLike>();
	for (const month of contract.months ?? []) {
		map.set(periodKey(month.periodYear, month.periodMonth), month);
	}
	return map;
}

export function closedPeriodIndex(periods: ClosedPeriod[] | null | undefined): Set<string> {
	const set = new Set<string>();
	for (const period of periods ?? []) {
		set.add(periodKey(period.periodYear, period.periodMonth));
	}
	return set;
}

export function isClosedPeriod(
	periods: ClosedPeriod[] | null | undefined,
	year: number,
	month: number,
): boolean {
	return closedPeriodIndex(periods).has(periodKey(year, month));
}

function toRawString(value: unknown): string {
	if (value === null || value === undefined) return '';
	if (typeof value === 'string') return value;
	if (typeof value === 'number' && Number.isFinite(value)) return String(value);
	return String(value);
}

function trimTrailingZeros(value: string): string {
	if (!value.includes('.')) return value;
	const trimmed = value.replace(/\.0+$/u, '').replace(/(\.\d*?)0+$/u, '$1');
	return trimmed.endsWith('.') ? trimmed.slice(0, -1) : trimmed;
}

export function normalizeProgressInput(raw: string): string {
	return raw.trim().replace(',', '.');
}

export function readServerProgress(
	contract: ContractLike,
	mode: ProgressMode,
	year: number,
	month: number,
): string {
	const cm = contractMonthIndex(contract).get(periodKey(year, month));
	if (!cm) return '';
	const raw =
		mode === 'plan'
			? cm.cumulativeProgress
			: (cm.realizationProgress ?? (cm as Record<string, unknown>).cumulativeRealizationProgress);
	const text = toRawString(raw).trim();
	if (text === '') return '';
	const normalized = normalizeProgressInput(text);
	if (!PROGRESS_RE.test(normalized)) return normalized;
	// Keep display compact (e.g. 50.0000 -> 50, 12.5000 -> 12.5) but preserve meaningful decimals.
	const num = Number(normalized);
	if (!Number.isFinite(num)) return normalized;
	return trimTrailingZeros(normalized);
}

export function validateProgressValue(raw: string): ProgressValidationResult {
	const normalized = normalizeProgressInput(raw);
	if (normalized === '') return { value: null };

	if (!PROGRESS_RE.test(normalized)) {
		return { value: null, error: 'Gunakan angka 0–100 (maks. 4 desimal).' };
	}

	const num = Number(normalized);
	if (!Number.isFinite(num) || num < 0 || num > 100) {
		return { value: null, error: 'Nilai harus antara 0 sampai 100.' };
	}

	return { value: normalized };
}

export function buildProgressValues(
	contracts: ContractLike[],
	months: CashFlowMonth[],
	mode: ProgressMode,
): Record<string, string> {
	const values: Record<string, string> = {};
	for (const contract of contracts) {
		for (const month of months) {
			const key = cellKey(contract.contractId, month.periodYear, month.periodMonth);
			const value = readServerProgress(contract, mode, month.periodYear, month.periodMonth);
			if (value !== '') values[key] = value;
		}
	}
	return values;
}

export function validateContractProgress(args: {
	contractId: string;
	months: CashFlowMonth[];
	values: Record<string, string>;
}): Record<string, string> {
	const errors: Record<string, string> = {};
	const sorted = [...args.months].sort(
		(a, b) => a.periodYear * 12 + a.periodMonth - (b.periodYear * 12 + b.periodMonth),
	);

	let previous: number | null = null;
	let previousLabel = '';

	for (const month of sorted) {
		const key = cellKey(args.contractId, month.periodYear, month.periodMonth);
		const raw = args.values[key] ?? '';
		const normalized = normalizeProgressInput(raw);
		if (normalized === '') continue;

		const checked = validateProgressValue(raw);
		if (checked.error || checked.value === null) {
			errors[key] = checked.error ?? 'Nilai progres tidak valid.';
			continue;
		}

		const current = Number(checked.value);
		if (previous !== null && current < previous) {
			errors[key] = `Nilai tidak boleh turun dari ${trimTrailingZeros(String(previous))}% (${previousLabel}).`;
			continue;
		}

		previous = current;
		previousLabel = `${monthLabel(month.periodYear, month.periodMonth)}`;
	}

	return errors;
}

export function validateAllProgress(args: {
	contracts: ContractLike[];
	months: CashFlowMonth[];
	values: Record<string, string>;
}): Record<string, string> {
	let errors: Record<string, string> = {};
	for (const contract of args.contracts) {
		errors = {
			...errors,
			...validateContractProgress({
				contractId: contract.contractId,
				months: args.months,
				values: args.values,
			}),
		};
	}
	return errors;
}

export function countFilledCells(args: {
	contracts: ContractLike[];
	months: CashFlowMonth[];
	values: Record<string, string>;
}): number {
	let count = 0;
	for (const contract of args.contracts) {
		for (const month of args.months) {
			const key = cellKey(contract.contractId, month.periodYear, month.periodMonth);
			if (normalizeProgressInput(args.values[key] ?? '') !== '') count += 1;
		}
	}
	return count;
}

export function countDirtyCells(args: {
	contracts: ContractLike[];
	months: CashFlowMonth[];
	baseline: Record<string, string>;
	draft: Record<string, string>;
}): number {
	let count = 0;
	for (const contract of args.contracts) {
		for (const month of args.months) {
			const key = cellKey(contract.contractId, month.periodYear, month.periodMonth);
			const base = normalizeProgressInput(args.baseline[key] ?? '');
			const next = normalizeProgressInput(args.draft[key] ?? '');
			if (base !== next) count += 1;
		}
	}
	return count;
}

export function buildProgressPayload(args: {
	contract: ContractLike;
	months: CashFlowMonth[];
	mode: ProgressMode;
	baseline: Record<string, string>;
	draft: Record<string, string>;
	closedPeriods: ClosedPeriod[] | null | undefined;
}): Array<{ periodYear: number; periodMonth: number; cumulativeProgress: string }> {
	const closed = closedPeriodIndex(args.closedPeriods);
	const plans: Array<{ periodYear: number; periodMonth: number; cumulativeProgress: string }> = [];

	for (const month of [...args.months].sort(
		(a, b) => a.periodYear * 12 + a.periodMonth - (b.periodYear * 12 + b.periodMonth),
	)) {
		const key = cellKey(args.contract.contractId, month.periodYear, month.periodMonth);
		const isClosed = closed.has(periodKey(month.periodYear, month.periodMonth));
		const baselineRaw = normalizeProgressInput(args.baseline[key] ?? '');
		const draftRaw = normalizeProgressInput(args.draft[key] ?? '');

		if (isClosed) {
			// Closed periods are immutable on the server; preserve the saved value when present.
			if (baselineRaw !== '') {
				const checked = validateProgressValue(baselineRaw);
				if (checked.value !== null) {
					plans.push({
						periodYear: month.periodYear,
						periodMonth: month.periodMonth,
						cumulativeProgress: checked.value,
					});
				}
			}
			continue;
		}

		if (draftRaw === '') continue;
		const checked = validateProgressValue(draftRaw);
		if (checked.value !== null) {
			plans.push({
				periodYear: month.periodYear,
				periodMonth: month.periodMonth,
				cumulativeProgress: checked.value,
			});
		}
	}

	return plans;
}

export function hasOpenMonthChanges(args: {
	contract: ContractLike;
	months: CashFlowMonth[];
	baseline: Record<string, string>;
	draft: Record<string, string>;
	closedPeriods: ClosedPeriod[] | null | undefined;
}): boolean {
	const closed = closedPeriodIndex(args.closedPeriods);
	for (const month of args.months) {
		const key = cellKey(args.contract.contractId, month.periodYear, month.periodMonth);
		if (closed.has(periodKey(month.periodYear, month.periodMonth))) continue;
		const base = normalizeProgressInput(args.baseline[key] ?? '');
		const next = normalizeProgressInput(args.draft[key] ?? '');
		if (base !== next) return true;
	}
	return false;
}

export function monthLabel(year: number, month: number): string {
	const date = new Date(Date.UTC(year, month - 1, 1));
	return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(
		date,
	);
}
