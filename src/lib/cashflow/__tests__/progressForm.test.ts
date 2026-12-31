import { describe, expect, it } from 'vitest';

import {
	buildProgressPayload,
	buildProgressValues,
	cellKey,
	countDirtyCells,
	countFilledCells,
	normalizeProgressInput,
	readServerProgress,
	validateAllProgress,
	validateContractProgress,
	validateProgressValue,
	type ContractLike,
} from '../progressForm';

const months = [
	{ periodYear: 2026, periodMonth: 1 },
	{ periodYear: 2026, periodMonth: 2 },
	{ periodYear: 2026, periodMonth: 3 },
];

const contract: ContractLike = {
	contractId: 'c1',
	contractName: 'Kontrak A',
	months: [
		{ periodYear: 2026, periodMonth: 1, cumulativeProgress: '10.0000', realizationProgress: '0' },
		{ periodYear: 2026, periodMonth: 2, cumulativeProgress: null, realizationProgress: '20.5' },
	],
};

describe('progressForm', () => {
	it('reads server progress as display-friendly strings', () => {
		expect(readServerProgress(contract, 'plan', 2026, 1)).toBe('10');
		expect(readServerProgress(contract, 'plan', 2026, 2)).toBe('');
		expect(readServerProgress(contract, 'realization', 2026, 1)).toBe('0');
		expect(readServerProgress(contract, 'realization', 2026, 2)).toBe('20.5');
	});

	it('normalizes commas and spaces', () => {
		expect(normalizeProgressInput(' 12,5 ')).toBe('12.5');
	});

	it('validates progress values', () => {
		expect(validateProgressValue(' 12,5 ')).toEqual({ value: '12.5' });
		expect(validateProgressValue('')).toEqual({ value: null });
		expect(validateProgressValue('100.1').error).toBeTruthy();
		expect(validateProgressValue('-1').error).toBeTruthy();
		expect(validateProgressValue('abc').error).toBeTruthy();
		expect(validateProgressValue('1.23456').error).toBeTruthy();
	});

	it('rejects decreasing cumulative values', () => {
		const values = {
			[cellKey('c1', 2026, 1)]: '50',
			[cellKey('c1', 2026, 2)]: '40',
		};
		const errors = validateContractProgress({ contractId: 'c1', months, values });
		expect(errors[cellKey('c1', 2026, 2)]).toContain('tidak boleh turun');
		expect(errors[cellKey('c1', 2026, 1)]).toBeUndefined();
	});

	it('ignores empty middle cells for monotonic check', () => {
		const values = {
			[cellKey('c1', 2026, 1)]: '50',
			[cellKey('c1', 2026, 2)]: '',
			[cellKey('c1', 2026, 3)]: '60',
		};
		const errors = validateContractProgress({ contractId: 'c1', months, values });
		expect(Object.keys(errors)).toHaveLength(0);
	});

	it('builds payload without empty open months but keeps closed baseline', () => {
		const baseline = {
			[cellKey('c1', 2026, 1)]: '10',
			[cellKey('c1', 2026, 2)]: '20',
		};
		const draft = {
			[cellKey('c1', 2026, 1)]: '10',
			[cellKey('c1', 2026, 2)]: '',
			[cellKey('c1', 2026, 3)]: '',
		};
		const payload = buildProgressPayload({
			contract,
			months,
			mode: 'plan',
			baseline,
			draft,
			closedPeriods: [{ periodYear: 2026, periodMonth: 1 }],
		});
		expect(payload).toEqual([{ periodYear: 2026, periodMonth: 1, cumulativeProgress: '10' }]);
	});

	it('does not send unchanged empty draft for open months', () => {
		const payload = buildProgressPayload({
			contract,
			months,
			mode: 'plan',
			baseline: {},
			draft: {},
			closedPeriods: [],
		});
		expect(payload).toEqual([]);
	});

	it('counts filled and dirty cells', () => {
		const baseline = buildProgressValues([contract], months, 'plan');
		const draft = { ...baseline, [cellKey('c1', 2026, 2)]: '15' };
		expect(countFilledCells({ contracts: [contract], months, values: baseline })).toBe(1);
		expect(countDirtyCells({ contracts: [contract], months, baseline, draft })).toBe(1);
	});

	it('validates all contracts', () => {
		const errors = validateAllProgress({
			contracts: [contract, { contractId: 'c2', contractName: 'Kontrak B', months: [] }],
			months,
			values: {
				[cellKey('c1', 2026, 1)]: '10',
				[cellKey('c1', 2026, 2)]: '9',
				[cellKey('c2', 2026, 1)]: '101',
			},
		});
		expect(errors[cellKey('c1', 2026, 2)]).toBeTruthy();
		expect(errors[cellKey('c2', 2026, 1)]).toBeTruthy();
	});
});
