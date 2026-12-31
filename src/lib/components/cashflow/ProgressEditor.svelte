<script lang="ts">
	import Alert from '$lib/components/ui/Alert.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import { apiRequest, errorMessage } from '$lib/api';
	import { periodLabel } from '$lib/format';
	import { toast } from '$lib/components/ui/toast.svelte';
	import { TriangleAlert as TriangleAlertIcon, Lock as LockIcon, Save as SaveIcon, RotateCcw as RotateCcwIcon, CircleCheck as CircleCheckIcon } from '@lucide/svelte';
	import {
		buildProgressPayload,
		buildProgressValues,
		cellKey,
		closedPeriodIndex,
		countDirtyCells,
		countFilledCells,
		hasOpenMonthChanges,
		normalizeProgressInput,
		periodKey,
		validateAllProgress,
		validateProgressValue,
		type CashFlowMonth,
		type ClosedPeriod,
		type ContractLike,
		type ProgressMode,
	} from '$lib/cashflow/progressForm';

	let {
		projectId,
		mode,
		contracts,
		months,
		closedPeriods,
		canEdit,
		roleLabel = '',
		onSaved,
	}: {
		projectId: string;
		mode: ProgressMode;
		contracts: ContractLike[];
		months: CashFlowMonth[];
		closedPeriods: ClosedPeriod[];
		canEdit: boolean;
		roleLabel?: string;
		onSaved: () => Promise<void> | void;
	} = $props();

	const title = $derived(
		mode === 'plan' ? 'Rencana Progres Kumulatif' : 'Realisasi Progres Kumulatif',
	);
	const subtitle = $derived(
		mode === 'plan'
			? 'Isi capaian rencana kumulatif per kontrak dan per bulan. Nilai ini menjadi dasar proyeksi cash in.'
			: 'Isi capaian realisasi kumulatif per kontrak dan per bulan. Nilai ini menjadi dasar realisasi cash in.',
	);
	const saveLabel = $derived(mode === 'plan' ? 'Simpan Rencana' : 'Simpan Realisasi');
	const action = $derived(mode === 'plan' ? 'save-progress' : 'save-realization-progress');
	const modeNoun = $derived(mode === 'plan' ? 'rencana' : 'realisasi');

	// Initialize once from server data. Draft is intentionally local so it survives
	// tab switches and page data refreshes (invalidateAll) while the user is editing.
	// svelte-ignore state_referenced_locally
	const initialBaseline = buildProgressValues(contracts, months, mode);
	let baseline = $state<Record<string, string>>({ ...initialBaseline });
	let draft = $state<Record<string, string>>({ ...initialBaseline });
	let errors = $state<Record<string, string>>({});
	let saving = $state(false);
	let submitError = $state('');
	let contractErrors = $state<Record<string, string>>({});
	let errorSummaryEl = $state<HTMLDivElement | null>(null);

	const closedSet = $derived(closedPeriodIndex(closedPeriods));
	const totalCells = $derived(contracts.length * months.length);
	const filledCount = $derived(countFilledCells({ contracts, months, values: draft }));
	const dirtyCount = $derived(countDirtyCells({ contracts, months, baseline, draft }));
	const hasDirty = $derived(dirtyCount > 0);

	function isClosed(year: number, month: number): boolean {
		return closedSet.has(periodKey(year, month));
	}

	function keyOf(contractId: string, year: number, month: number): string {
		return cellKey(contractId, year, month);
	}

	function valueOf(contractId: string, year: number, month: number): string {
		return draft[keyOf(contractId, year, month)] ?? '';
	}

	function setValue(contractId: string, year: number, month: number, value: string) {
		const key = keyOf(contractId, year, month);
		draft[key] = value;
		if (errors[key]) {
			const copy = { ...errors };
			delete copy[key];
			errors = copy;
		}
		if (submitError) submitError = '';
	}

	function validateCell(contractId: string, year: number, month: number) {
		const key = keyOf(contractId, year, month);
		const raw = draft[key] ?? '';
		const checked = validateProgressValue(raw);
		const copy = { ...errors };
		if (checked.error) {
			copy[key] = checked.error;
		} else {
			delete copy[key];
			// Normalize on blur (e.g. "12,5" -> "12.5", trim spaces) but keep empty as empty.
			if (checked.value === null) {
				if (normalizeProgressInput(raw) === '') draft[key] = '';
			} else {
				draft[key] = checked.value;
			}
		}
		errors = copy;
	}

	function resetChanges() {
		draft = { ...baseline };
		errors = {};
		submitError = '';
		contractErrors = {};
	}

	function inputId(contractId: string, year: number, month: number): string {
		return `progress-${mode}-${keyOf(contractId, year, month).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
	}

	function mobileInputId(contractId: string, year: number, month: number): string {
		return `${inputId(contractId, year, month)}-m`;
	}

	function focusCell(key: string) {
		const base = `progress-${mode}-${key.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
		for (const id of [base, `${base}-m`]) {
			const el = document.getElementById(id);
			if (el instanceof HTMLElement) {
				const visible = el.getClientRects().length > 0;
				if (!visible) continue;
				el.focus();
				el.scrollIntoView({ block: 'center', inline: 'center' });
				return;
			}
		}
		// Fallback: focus any match (e.g. if layout is unusual)
		const fallback = document.getElementById(base) ?? document.getElementById(`${base}-m`);
		if (fallback instanceof HTMLElement) {
			fallback.focus();
			fallback.scrollIntoView({ block: 'center', inline: 'center' });
		}
	}

	function errorId(contractId: string, year: number, month: number): string {
		return `err-${mode}-${keyOf(contractId, year, month).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
	}

	function buildContractPayload(contract: ContractLike) {
		return buildProgressPayload({
			contract,
			months,
			mode,
			baseline,
			draft,
			closedPeriods,
		});
	}

	async function save() {
		if (saving || !canEdit) return;
		submitError = '';
		contractErrors = {};

		const nextErrors = validateAllProgress({ contracts, months, values: draft });
		errors = nextErrors;

		const errorKeys = Object.keys(nextErrors);
		if (errorKeys.length > 0) {
			submitError = `Ada ${errorKeys.length} sel yang perlu diperbaiki sebelum disimpan.`;
			queueMicrotask(() => {
				errorSummaryEl?.focus();
				errorSummaryEl?.scrollIntoView({ block: 'nearest' });
			});
			return;
		}

		const changedContracts = contracts.filter((contract) =>
			hasOpenMonthChanges({ contract, months, baseline, draft, closedPeriods }),
		);

		if (changedContracts.length === 0) {
			toast.info('Tidak ada perubahan untuk disimpan.');
			return;
		}

		// Guard: don't wipe all open-month values for a contract unless there is a closed baseline to keep.
		for (const contract of changedContracts) {
			const payload = buildContractPayload(contract);
			const hasClosedBaseline = months.some((m) => {
				const key = keyOf(contract.contractId, m.periodYear, m.periodMonth);
				return isClosed(m.periodYear, m.periodMonth) && normalizeProgressInput(baseline[key] ?? '') !== '';
			});
			const hasOpenValue = months.some((m) => {
				const key = keyOf(contract.contractId, m.periodYear, m.periodMonth);
				return !isClosed(m.periodYear, m.periodMonth) && normalizeProgressInput(draft[key] ?? '') !== '';
			});
			if (payload.length === 0 && !hasClosedBaseline && !hasOpenValue) {
				submitError = `Kontrak "${contract.contractName}" belum memiliki nilai. Isi minimal satu bulan sebelum menyimpan.`;
				return;
			}
			// Also prevent accidental full-clear when user deleted everything on a contract that previously had values.
			const hadAnyBaseline = months.some((m) => normalizeProgressInput(baseline[keyOf(contract.contractId, m.periodYear, m.periodMonth)] ?? '') !== '');
			if (!hasOpenValue && !hasClosedBaseline && hadAnyBaseline) {
				// This means user cleared all open values and there is no closed baseline; payload would be empty.
				// That's allowed by the product copy? The copy says "Kosongkan satu sel..." (single). Clearing all means delete all.
				// We'll allow it by sending nothing? No - API requires plans min(1). So block with a clear message.
				submitError = `Semua nilai ${modeNoun} pada "${contract.contractName}" dikosongkan. Isi minimal satu bulan, atau batalkan perubahan.`;
				return;
			}
		}

		saving = true;
		const succeeded: string[] = [];
		const failed: Array<{ name: string; message: string }> = [];

		for (const contract of changedContracts) {
			const payload = buildContractPayload(contract);
			if (payload.length === 0) {
				// Nothing to send for this contract (e.g. only local normalization changed but values map to same baseline).
				continue;
			}
			try {
				await apiRequest(`/api/projects/${projectId}/cashflow`, {
					method: 'POST',
					body: JSON.stringify({
						action,
						payload: { contractId: contract.contractId, plans: payload, replaceMissing: true },
					}),
				});
				succeeded.push(contract.contractId);

				// Commit saved values into baseline for this contract.
				const nextBaseline = { ...baseline };
				const nextDraft = { ...draft };
				for (const month of months) {
					const key = keyOf(contract.contractId, month.periodYear, month.periodMonth);
					if (isClosed(month.periodYear, month.periodMonth)) {
						// keep baseline as-is
						nextDraft[key] = nextBaseline[key] ?? '';
						continue;
					}
					const raw = normalizeProgressInput(draft[key] ?? '');
					if (raw === '') {
						delete nextBaseline[key];
						delete nextDraft[key];
					} else {
						const checked = validateProgressValue(raw);
						if (checked.value !== null) {
							nextBaseline[key] = checked.value;
							nextDraft[key] = checked.value;
						}
					}
				}
				baseline = nextBaseline;
				draft = nextDraft;
			} catch (e) {
				const message = errorMessage(e);
				failed.push({ name: contract.contractName, message });
				contractErrors = { ...contractErrors, [contract.contractId]: message };
			}
		}

		saving = false;

		if (failed.length === 0 && succeeded.length > 0) {
			toast.success(mode === 'plan' ? 'Rencana progres berhasil disimpan.' : 'Realisasi progres berhasil disimpan.');
			errors = {};
			submitError = '';
			contractErrors = {};
			await onSaved();
			return;
		}

		if (succeeded.length > 0 && failed.length > 0) {
			toast.warning(`Sebagian tersimpan. ${failed.length} kontrak gagal disimpan.`);
			submitError = `Sebagian data berhasil disimpan, tetapi ${failed.length} kontrak gagal. Perbaiki lalu coba lagi.`;
		} else if (failed.length > 0) {
			toast.error(`Gagal menyimpan ${modeNoun} progres.`);
			submitError = `Gagal menyimpan ${modeNoun}. Periksa pesan error lalu coba lagi.`;
		} else {
			toast.info('Tidak ada perubahan untuk disimpan.');
		}
	}

	const errorEntries = $derived(
		Object.entries(errors).map(([key, message]) => {
			// key format: contractId|YYYY-M
			const [contractId, period] = key.split('|');
			const contract = contracts.find((c) => c.contractId === contractId);
			const [y, m] = (period ?? '').split('-').map((n) => Number(n));
			const label = contract
				? `${contract.contractName} — ${Number.isFinite(y) && Number.isFinite(m) ? periodLabel(y, m, 'long') : period}`
				: key;
			return { key, message, label, contractId, year: y, month: m };
		}),
	);
</script>

<section class="rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]" aria-labelledby={`progress-${mode}-title`}>
	<div class="border-b border-slate-100 px-5 py-5 sm:px-6">
		<div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
			<div class="flex items-start gap-3">
				<span class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl {mode === 'plan' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}">
					{#if mode === 'plan'}
						<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>
					{:else}
						<CircleCheckIcon class="size-5" aria-hidden="true" />
					{/if}
				</span>
				<div class="min-w-0">
					<div class="flex flex-wrap items-center gap-2">
						<h2 id={`progress-${mode}-title`} class="text-lg font-semibold text-slate-900">{title}</h2>
						{#if hasDirty}
							<Badge tone="amber">{dirtyCount} sel berubah</Badge>
						{:else}
							<Badge tone="slate">Tersimpan</Badge>
						{/if}
					</div>
					<p class="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p>
					<p class="mt-1 text-sm text-slate-500">Isi angka 0–100%. Kosongkan sel untuk menghapus nilai bulan itu. Nilai tidak boleh turun dari bulan sebelumnya.</p>
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
				<span class="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200"><span class="font-semibold text-slate-900">{filledCount}</span> / {totalCells} sel terisi</span>
			</div>
		</div>
	</div>

	<div class="space-y-4 px-5 py-5 sm:px-6">
		{#if !canEdit}
			<Alert tone="info" title="Mode lihat saja">
				Anda masuk sebagai <span class="font-semibold">{roleLabel || 'pengguna proyek'}</span>. Hanya ADMIN atau KEUANGAN yang dapat mengubah {modeNoun} progres.
			</Alert>
		{/if}

		{#if submitError}
			<div bind:this={errorSummaryEl} tabindex="-1" role="alert" aria-labelledby={`progress-${mode}-error-title`} class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-rose-900 outline-none focus:ring-4 focus:ring-rose-100">
				<div class="flex items-start gap-3">
					<TriangleAlertIcon class="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
					<div class="min-w-0">
						<h3 id={`progress-${mode}-error-title`} class="text-sm font-semibold">Perlu diperbaiki</h3>
						<p class="mt-1 text-sm text-rose-800">{submitError}</p>
						{#if errorEntries.length > 0}
							<ul class="mt-3 space-y-1.5">
								{#each errorEntries as entry (entry.key)}
									<li>
										<button type="button" class="text-left text-sm font-medium text-rose-800 underline decoration-rose-300 underline-offset-2 hover:text-rose-950 focus-visible:outline-2 focus-visible:outline-rose-600" onclick={() => focusCell(entry.key)}>
											{entry.label}: {entry.message}
										</button>
									</li>
								{/each}
							</ul>
						{/if}
						{#if Object.keys(contractErrors).length > 0}
							<ul class="mt-3 space-y-1 text-sm text-rose-800">
								{#each Object.entries(contractErrors) as [contractId, message] (contractId)}
									<li><span class="font-medium">{contracts.find((x) => x.contractId === contractId)?.contractName ?? 'Kontrak'}:</span> {message}</li>
								{/each}
							</ul>
						{/if}
					</div>
				</div>
			</div>
		{/if}

		{#if contracts.length === 0}
			<EmptyState title="Belum ada kontrak" description="Tambahkan kontrak pada tab Master Kontrak agar progres bisa diisi." />
		{:else if months.length === 0}
			<EmptyState title="Periode belum tersedia" description="Periode cash flow belum terbentuk. Periksa pengaturan periode proyek." />
		{:else}
			<!-- Desktop table -->
			<div class="hidden md:block">
				<div class="matrix-scroll max-h-[65vh] overflow-auto rounded-xl border border-slate-200 bg-white">
					<table class="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm">
						<caption class="sr-only">Editor {modeNoun} progres kumulatif per kontrak dan bulan</caption>
						<thead>
							<tr class="text-xs font-semibold uppercase tracking-wide text-slate-700">
								<th scope="col" class="sticky-col sticky top-0 z-30 border-b border-slate-200 bg-slate-100 px-4 py-3 text-left">
									Kontrak
								</th>
								{#each months as month (periodKey(month.periodYear, month.periodMonth))}
									<th scope="col" class="sticky top-0 z-20 min-w-28 border-b border-slate-200 bg-slate-100 px-3 py-3 text-right {isClosed(month.periodYear, month.periodMonth) ? 'text-slate-500' : ''}">
										<div class="flex items-center justify-end gap-1.5">
											{#if isClosed(month.periodYear, month.periodMonth)}<LockIcon class="size-3.5" aria-hidden="true" />{/if}
											<span>{periodLabel(month.periodYear, month.periodMonth)}</span>
										</div>
										{#if isClosed(month.periodYear, month.periodMonth)}<span class="mt-1 block text-[11px] font-medium normal-case tracking-normal text-slate-500">Terkunci</span>{/if}
									</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each contracts as contract, rowIndex (contract.contractId)}
								<tr class={rowIndex % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
									<th scope="row" class="sticky-col border-b border-slate-100 px-4 py-3 align-top text-left font-medium text-slate-900 {rowIndex % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}">
										<div class="min-w-[220px]">
											<p class="font-semibold text-slate-900">{contract.contractName}</p>
											<p class="mt-0.5 text-xs text-slate-500">{months.length} periode</p>
										</div>
									</th>
									{#each months as month (periodKey(month.periodYear, month.periodMonth))}
										<td class="border-b border-slate-100 px-3 py-2.5 align-top">
											<div class="min-w-28">
												{#if !canEdit}
													<div class="flex h-12 w-full items-center justify-end rounded-xl border border-slate-200 bg-slate-50 px-3 text-base font-semibold tabular-nums text-slate-700" aria-label={`${mode === 'plan' ? 'Rencana' : 'Realisasi'} progres ${contract.contractName} ${periodLabel(month.periodYear, month.periodMonth, 'long')}`}>
														{#if valueOf(contract.contractId, month.periodYear, month.periodMonth) !== ''}
															{valueOf(contract.contractId, month.periodYear, month.periodMonth)}<span class="ml-1 text-sm font-medium text-slate-400">%</span>
														{:else}
															<span class="font-normal text-slate-400">—</span>
														{/if}
													</div>
												{:else}
													<div class="relative">
														<input
															id={inputId(contract.contractId, month.periodYear, month.periodMonth)}
															type="text"
															inputmode="decimal"
															autocomplete="off"
															spellcheck="false"
															value={valueOf(contract.contractId, month.periodYear, month.periodMonth)}
															oninput={(e) => setValue(contract.contractId, month.periodYear, month.periodMonth, e.currentTarget.value)}
															onblur={() => validateCell(contract.contractId, month.periodYear, month.periodMonth)}
															disabled={isClosed(month.periodYear, month.periodMonth)}
															placeholder="—"
															aria-label={`${mode === 'plan' ? 'Rencana' : 'Realisasi'} progres ${contract.contractName} ${periodLabel(month.periodYear, month.periodMonth, 'long')}`}
															aria-invalid={errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? 'true' : undefined}
															aria-describedby={errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? errorId(contract.contractId, month.periodYear, month.periodMonth) : undefined}
															class="h-12 w-full min-w-28 rounded-xl border px-3 pr-9 text-right text-base font-semibold tabular-nums text-slate-900 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 {errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-100' : isClosed(month.periodYear, month.periodMonth) ? 'border-slate-200 bg-slate-100' : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500 focus:ring-indigo-100'}"
														/>
														<span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium {isClosed(month.periodYear, month.periodMonth) ? 'text-slate-400' : 'text-slate-500'}">%</span>
													</div>
													{#if errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)]}
														<p id={errorId(contract.contractId, month.periodYear, month.periodMonth)} class="mt-1.5 text-xs leading-5 text-rose-700" role="alert">{errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)]}</p>
													{:else if isClosed(month.periodYear, month.periodMonth)}
														<p class="mt-1.5 flex items-center gap-1 text-xs text-slate-500"><LockIcon class="size-3" aria-hidden="true" />Periode ditutup</p>
													{/if}
												{/if}
											</div>
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>

			<!-- Mobile cards -->
			<div class="space-y-3 md:hidden">
				{#each contracts as contract, index (contract.contractId)}
					<details class="rounded-xl border border-slate-200 bg-white" open={index === 0}>
						<summary class="cursor-pointer list-none px-4 py-4 [&::-webkit-details-marker]:hidden">
							<div class="flex items-center justify-between gap-3">
								<div>
									<p class="font-semibold text-slate-900">{contract.contractName}</p>
									<p class="mt-0.5 text-xs text-slate-500">{months.length} periode</p>
								</div>
								<span class="text-sm font-medium text-indigo-700">Buka</span>
							</div>
						</summary>
						<div class="border-t border-slate-100 px-4 py-4">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								{#each months as month (periodKey(month.periodYear, month.periodMonth))}
									<label class="block">
										<span class="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
											{periodLabel(month.periodYear, month.periodMonth, 'long')}
											{#if isClosed(month.periodYear, month.periodMonth)}<span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"><LockIcon class="size-3" aria-hidden="true" />Terkunci</span>{/if}
										</span>
										{#if !canEdit}
											<div class="flex h-12 w-full items-center justify-end rounded-xl border border-slate-200 bg-slate-50 px-3 text-base font-semibold tabular-nums text-slate-700">
												{#if valueOf(contract.contractId, month.periodYear, month.periodMonth) !== ''}
													{valueOf(contract.contractId, month.periodYear, month.periodMonth)}<span class="ml-1 text-sm font-medium text-slate-400">%</span>
												{:else}
													<span class="font-normal text-slate-400">—</span>
												{/if}
											</div>
										{:else}
											<div class="relative">
												<input
													id={mobileInputId(contract.contractId, month.periodYear, month.periodMonth)}
													type="text"
													inputmode="decimal"
													autocomplete="off"
													spellcheck="false"
													value={valueOf(contract.contractId, month.periodYear, month.periodMonth)}
													oninput={(e) => setValue(contract.contractId, month.periodYear, month.periodMonth, e.currentTarget.value)}
													onblur={() => validateCell(contract.contractId, month.periodYear, month.periodMonth)}
													disabled={isClosed(month.periodYear, month.periodMonth)}
													placeholder="Contoh: 25.5"
													aria-label={`${mode === 'plan' ? 'Rencana' : 'Realisasi'} progres ${contract.contractName} ${periodLabel(month.periodYear, month.periodMonth, 'long')}`}
													aria-invalid={errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? 'true' : undefined}
													aria-describedby={errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? `${errorId(contract.contractId, month.periodYear, month.periodMonth)}-m` : undefined}
													class="h-12 w-full rounded-xl border px-3 pr-9 text-right text-base font-semibold tabular-nums text-slate-900 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 {errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)] ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-100' : isClosed(month.periodYear, month.periodMonth) ? 'border-slate-200 bg-slate-100' : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500 focus:ring-indigo-100'}"
												/>
												<span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">%</span>
											</div>
											{#if errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)]}
												<p id={`${errorId(contract.contractId, month.periodYear, month.periodMonth)}-m`} class="mt-1.5 text-xs leading-5 text-rose-700" role="alert">{errors[keyOf(contract.contractId, month.periodYear, month.periodMonth)]}</p>
											{/if}
										{/if}
									</label>
								{/each}
							</div>
						</div>
					</details>
				{/each}
			</div>
		{/if}

		<div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
			<p class="text-sm text-slate-500">
				{#if canEdit}
					Perubahan hanya disimpan saat Anda menekan <span class="font-medium text-slate-700">{saveLabel}</span>.
				{:else}
					Data ditampilkan sebagai referensi.
				{/if}
			</p>
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
				{#if canEdit}
					<Button variant="outline" class="h-11 px-5" disabled={!hasDirty || saving} onclick={resetChanges}>
						<RotateCcwIcon class="size-4" aria-hidden="true" />
						Batalkan perubahan
					</Button>
					<Button variant="primary" class="h-11 px-5" disabled={!hasDirty || saving} loading={saving} onclick={save}>
						<SaveIcon class="size-4" aria-hidden="true" />
						{saveLabel}
					</Button>
				{/if}
			</div>
		</div>
	</div>
</section>
