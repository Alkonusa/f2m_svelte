import { describe, it, expect } from 'vitest';
import { replacePoPaymentTerms } from '$lib/server/services/paymentTermService';

describe('repro', () => {
  it('replaces terms', async () => {
    const result = await replacePoPaymentTerms(
      'cmyb0hv100004esdoo0fg13oq', // purchasing
      'cmyb0hv8s0006esdoomb8iakx',
      'cmyb271e40010esfwk3f3rgt4',
      { terms: [
        { id: 'cmyb271e50011esfw1x4wsjxb', label: 'DP', sortOrder: 0, percentage: '20', amount: null, plannedDate: '2026-07-20', paymentMethod: 'TRANSFER', status: 'BELUM_BAYAR', giroNumber: null, giroDueDate: null, paidDate: null, notes: null },
        { id: 'cmyb271e50012esfww7arrbs1', label: 'Pelunasan', sortOrder: 1, percentage: '80', amount: null, plannedDate: '2026-08-19', paymentMethod: 'TRANSFER', status: 'BELUM_BAYAR', giroNumber: null, giroDueDate: null, paidDate: null, notes: null },
      ]}
    );
    console.log(result);
    expect(result.length).toBe(2);
  }, 30000);
});
