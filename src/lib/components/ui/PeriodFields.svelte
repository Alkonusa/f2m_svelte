<script lang="ts">
  import Field from './Field.svelte';
  import Select from './Select.svelte';
  import { monthName } from '$lib/format';
  let { month = $bindable<number | ''>(''), year = $bindable<number | ''>(''), monthLabel, yearLabel, monthId, yearId, allowEmpty = false, disabled = false, years }: {
    month?: number | ''; year?: number | ''; monthLabel: string; yearLabel: string; monthId: string; yearId: string;
    allowEmpty?: boolean; disabled?: boolean; years?: number[];
  } = $props();
  const yearOptions = $derived(years ?? Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i));
</script>

<div class="grid grid-cols-2 gap-3">
  <Field label={monthLabel} htmlFor={monthId}>
    <Select id={monthId} disabled={disabled} bind:value={() => String(month), (v) => (month = v === '' ? '' : Number(v))}>
      {#if allowEmpty}<option value="">—</option>{/if}
      {#each [1,2,3,4,5,6,7,8,9,10,11,12] as m (m)}<option value={String(m)}>{monthName(m)}</option>{/each}
    </Select>
  </Field>
  <Field label={yearLabel} htmlFor={yearId}>
    <Select id={yearId} disabled={disabled} bind:value={() => String(year), (v) => (year = v === '' ? '' : Number(v))}>
      {#if allowEmpty}<option value="">—</option>{/if}
      {#each yearOptions as y (y)}<option value={String(y)}>{y}</option>{/each}
    </Select>
  </Field>
</div>
