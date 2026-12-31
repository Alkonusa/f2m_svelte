<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { Input } from './shadcn/input';
  import { Label } from './shadcn/label';
  import { cn } from '$lib/cn';

  let { label, value = $bindable(''), error, hint, type = 'text', name, id, required = false, disabled = false, readonly = false, placeholder = '', autocomplete, inputmode, step, min, max, maxlength, ariaLabel, class: className = '' }: {
    label?: string; value?: string; error?: string; hint?: string; type?: string; name?: string; id?: string; required?: boolean; disabled?: boolean; readonly?: boolean; placeholder?: string; autocomplete?: HTMLInputAttributes['autocomplete'];
    inputmode?: HTMLInputAttributes['inputmode']; step?: string; min?: string; max?: string; maxlength?: number; ariaLabel?: string; class?: string;
  } = $props();
  const inputId = id ?? name;
  const describedBy = $derived(error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined);
</script>
<div class="space-y-1.5">
  {#if label}<Label for={inputId} class="text-slate-700">{label}{#if required}<span class="text-rose-600" aria-hidden="true"> *</span>{/if}</Label>{/if}
  <Input
    id={inputId}
    {name}
    {type}
    {required}
    {disabled}
    {readonly}
    {placeholder}
    {autocomplete}
    {step}
    {min}
    {max}
    {maxlength}
    aria-label={ariaLabel}
    aria-describedby={describedBy}
    inputmode={inputmode ?? (type === 'number' ? 'decimal' : undefined)}
    bind:value
    aria-invalid={error ? 'true' : undefined}
    class={cn('h-9 bg-white disabled:bg-slate-100', error && 'border-rose-400 focus-visible:ring-rose-200', className)}
  />
  {#if error}<p id={`${inputId}-error`} class="text-xs font-medium text-rose-600" role="alert">{error}</p>{:else if hint}<p id={`${inputId}-hint`} class="text-xs text-slate-500">{hint}</p>{/if}
</div>
