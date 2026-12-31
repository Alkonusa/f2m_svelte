<script lang="ts">
	import Card from '$lib/components/ui/Card.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
	import CashFlowChart from '$lib/components/ui/CashFlowChart.svelte';
	import TermActionDialog from '$lib/components/dialogs/TermActionDialog.svelte';
	import ProgressEditor from '$lib/components/cashflow/ProgressEditor.svelte';
	import { formatCurrency, formatDate, periodLabel } from '$lib/format';
	import { invalidateAll } from '$app/navigation';
	import { PO_PAYMENT_METHOD_LABELS, roleLabel } from '$lib/roles';
	import { periodKey } from '$lib/cashflow/progressForm';
	import {
		TriangleAlert as TriangleAlertIcon,
		Wallet as WalletIcon,
		CalendarRange as CalendarRangeIcon,
		ChartLine as ChartLineIcon,
		CircleCheckBig as CircleCheckBigIcon,
		ShieldCheck as ShieldCheckIcon,
		ChevronDown as ChevronDownIcon,
	} from '@lucide/svelte';

	let { data } = $props();
	const project = $derived(data.project as Record<string, any>);
	const cashFlow = $derived(data.cashFlow as Record<string, any> | null);
	const effectiveRole = $derived(((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string);
	const canManageFinance = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole));
	const months = $derived((cashFlow?.months ?? []) as Array<any>);
	const contracts = $derived((cashFlow?.contracts ?? []) as Array<any>);
	const items = $derived((cashFlow?.items ?? []) as Array<any>);
	const reconciliation = $derived(cashFlow?.reconciliation ?? { isBalanced: true, totalVariance: '0', items: [] });
	const closedPeriods = $derived((cashFlow?.closedPeriods ?? []) as Array<{ periodYear: number; periodMonth: number }>);
	const hasDeficit = $derived(cashFlow?.hasDeficitAlert === true);
	const firstDeficit = $derived(cashFlow?.firstDeficitPeriod);
	const warnings = $derived((cashFlow?.warnings ?? []) as string[]);
	const progress = $derived(cashFlow?.progress ?? { isComplete: false, incompleteContracts: [] });
	const openingBalance = $derived(cashFlow?.openingBalance ?? '0');

	let termAction: { open: boolean; term: any } = $state({ open: false, term: null });
	let progressTab = $state<'plan' | 'realization'>('plan');

	function openTermAction(term: any) {
		termAction = { open: true, term };
	}

	function monthMap(list: Array<any> | null | undefined): Map<string, any> {
		const map = new Map<string, any>();
		for (const item of list ?? []) {
			if (item && typeof item.periodYear === 'number' && typeof item.periodMonth === 'number') {
				map.set(periodKey(item.periodYear, item.periodMonth), item);
			}
		}
		return map;
	}

	function contractMonth(contract: any, year: number, month: number): any | null {
		return monthMap(contract?.months).get(periodKey(year, month)) ?? null;
	}

	function itemPeriod(item: any, year: number, month: number): any | null {
		return (item?.periods ?? []).find((p: any) => p.periodYear === year && p.periodMonth === month) ?? null;
	}

	function planFilledCount(): number {
		let count = 0;
		for (const c of contracts) {
			const byMonth = monthMap(c.months);
			for (const m of months) {
				const cm = byMonth.get(periodKey(m.periodYear, m.periodMonth));
				if (cm?.cumulativeProgress !== null && cm?.cumulativeProgress !== undefined && String(cm.cumulativeProgress).trim() !== '') count += 1;
			}
		}
		return count;
	}

	function realizationFilledCount(): number {
		let count = 0;
		for (const c of contracts) {
			const byMonth = monthMap(c.months);
			for (const m of months) {
				const cm = byMonth.get(periodKey(m.periodYear, m.periodMonth));
				const value = cm?.realizationProgress;
				if (value !== null && value !== undefined && String(value).trim() !== '') count += 1;
			}
		}
		return count;
	}

	const totalCells = $derived(contracts.length * months.length);
	const planFilled = $derived(planFilledCount());
	const realizationFilled = $derived(realizationFilledCount());
	const planPct = $derived(totalCells > 0 ? Math.round((planFilled / totalCells) * 100) : 0);
	const realizationPct = $derived(totalCells > 0 ? Math.round((realizationFilled / totalCells) * 100) : 0);

	function fmtOrDash(value: unknown): string {
		if (value === null || value === undefined || value === '' || Number(value) === 0) return '—';
		return formatCurrency(String(value));
	}

	function progressSeries() {
		const colors = ['#4f46e5', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899'];
		return contracts.map((c: any, i: number) => {
			const byMonth = monthMap(c.months);
			return {
				label: c.contractName,
				data: months.map((m: any) => {
					const cm = byMonth.get(periodKey(m.periodYear, m.periodMonth));
					return cm?.cumulativeProgress !== null && cm?.cumulativeProgress !== undefined && String(cm.cumulativeProgress).trim() !== ''
						? Number(cm.cumulativeProgress)
						: null;
				}),
				color: colors[i % colors.length],
				kind: 'line' as const,
				fill: false,
			};
		});
	}

	async function handleSaved() {
		await invalidateAll();
	}
</script>

<svelte:head><title>Progres &amp; Arus Kas — {project.name} | F2M</title></svelte:head>

<div class="space-y-6">
	<!-- 1. Ringkasan halaman -->
	<section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-[var(--shadow-card)] sm:px-6">
		<div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
			<div class="max-w-3xl">
				<div class="flex flex-wrap items-center gap-2">
					<span class="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">Progres &amp; Arus Kas</span>
					<span class="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">{months.length} bulan periode</span>
					<span class="inline-flex items-center rounded-full {progress.isComplete ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'} px-3 py-1 text-xs font-medium ring-1">{progress.isComplete ? 'Progres lengkap' : 'Perlu cek progres'}</span>
				</div>
				<h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-900">Pantau progres, lalu pastikan arus kas tetap aman</h1>
				<p class="mt-2 text-sm leading-6 text-slate-600">Isi rencana dan realisasi progres kumulatif per kontrak. Data ini dipakai untuk menghitung cash in, memantau defisit, dan menyiapkan penutupan periode.</p>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				<div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
					<p class="text-xs font-medium uppercase tracking-wide text-slate-500">Saldo awal</p>
					<p class="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCurrency(openingBalance)}</p>
				</div>
			</div>
		</div>

		<div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<div class="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
				<div class="flex items-center gap-3">
					<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 ring-1 ring-slate-200"><CalendarRangeIcon class="size-5" aria-hidden="true" /></span>
					<div>
						<p class="text-sm font-medium text-slate-600">Kontrak aktif</p>
						<p class="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{contracts.length}</p>
					</div>
				</div>
				<p class="mt-3 text-xs text-slate-500">{months.length} bulan dalam matriks cash flow.</p>
			</div>

			<div class="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
				<div class="flex items-center justify-between gap-3">
					<div class="flex items-center gap-3">
						<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-600 ring-1 ring-slate-200"><ChartLineIcon class="size-5" aria-hidden="true" /></span>
						<div>
							<p class="text-sm font-medium text-slate-600">Rencana terisi</p>
							<p class="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{planFilled}<span class="ml-1 text-sm font-medium text-slate-500">/ {totalCells}</span></p>
						</div>
					</div>
					<span class="text-sm font-semibold text-slate-700">{planPct}%</span>
				</div>
				<div class="mt-3 h-2 rounded-full bg-slate-200" aria-hidden="true"><div class="h-2 rounded-full bg-indigo-500 transition-all duration-300" style={`width:${planPct}%`}></div></div>
			</div>

			<div class="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
				<div class="flex items-center justify-between gap-3">
					<div class="flex items-center gap-3">
						<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 ring-1 ring-slate-200"><CircleCheckBigIcon class="size-5" aria-hidden="true" /></span>
						<div>
							<p class="text-sm font-medium text-slate-600">Realisasi terisi</p>
							<p class="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{realizationFilled}<span class="ml-1 text-sm font-medium text-slate-500">/ {totalCells}</span></p>
						</div>
					</div>
					<span class="text-sm font-semibold text-slate-700">{realizationPct}%</span>
				</div>
				<div class="mt-3 h-2 rounded-full bg-slate-200" aria-hidden="true"><div class="h-2 rounded-full bg-emerald-500 transition-all duration-300" style={`width:${realizationPct}%`}></div></div>
			</div>

			<div class="rounded-xl border {hasDeficit ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-slate-50/70'} p-4">
				<div class="flex items-center gap-3">
					<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white {hasDeficit ? 'text-rose-600 ring-rose-200' : 'text-emerald-600 ring-slate-200'} ring-1"><WalletIcon class="size-5" aria-hidden="true" /></span>
					<div>
						<p class="text-sm font-medium text-slate-600">Saldo akhir proyeksi</p>
						<p class="mt-0.5 text-xl font-semibold tabular-nums {hasDeficit ? 'text-rose-700' : 'text-slate-900'}">{formatCurrency(cashFlow?.totals?.closingCashBalance ?? '0')}</p>
					</div>
				</div>
				<div class="mt-3 flex flex-wrap items-center gap-2">
					{#if hasDeficit}
						<span class="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200"><TriangleAlertIcon class="size-3.5" aria-hidden="true" />Defisit kas</span>
					{:else}
						<span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"><ShieldCheckIcon class="size-3.5" aria-hidden="true" />Aman</span>
					{/if}
					{#if reconciliation.isBalanced}
						<span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">CQ = 0</span>
					{:else}
						<span class="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200">CQ ≠ 0</span>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- 2. Peringatan -->
	{#if hasDeficit && firstDeficit}
		<Alert tone="danger" title="Peringatan defisit kas">
			Bulan pertama defisit: <span class="font-semibold">{periodLabel(firstDeficit.periodYear, firstDeficit.periodMonth, 'long')}</span>. Periksa jadwal cash out atau percepat rencana cash in.
		</Alert>
	{/if}
	{#if !reconciliation.isBalanced}
		<Alert tone="warning" title="Rekonsiliasi belum seimbang">
			Ada {reconciliation.unbalancedCount ?? reconciliation.items?.length ?? 0} item dengan selisih CQ. Cek rincian cash out sebelum menutup periode.
		</Alert>
	{/if}
	{#if warnings.length}
		<Alert tone="warning" title="Catatan yang perlu diperhatikan">
			<ul class="ml-4 list-disc space-y-1 text-sm">
				{#each warnings as w (w)}<li>{w}</li>{/each}
			</ul>
		</Alert>
	{/if}

	<!-- 3. Editor progres (paling penting, ditaruh di atas) -->
	<section class="space-y-4" aria-labelledby="progress-editor-heading">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<h2 id="progress-editor-heading" class="text-xl font-semibold text-slate-900">Input progres</h2>
				<p class="mt-1 text-sm text-slate-600">Pilih jenis progres, isi persentase kumulatif, lalu simpan. Perubahan tidak akan hilang saat Anda pindah tab.</p>
			</div>
			<div class="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200">
				<button
					type="button"
					class="rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-indigo-600 {progressTab === 'plan' ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'}"
					aria-pressed={progressTab === 'plan'}
					onclick={() => (progressTab = 'plan')}
				>
					Rencana
				</button>
				<button
					type="button"
					class="rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-indigo-600 {progressTab === 'realization' ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'}"
					aria-pressed={progressTab === 'realization'}
					onclick={() => (progressTab = 'realization')}
				>
					Realisasi
				</button>
			</div>
		</div>

		<div class={progressTab === 'plan' ? '' : 'hidden'}>
			<ProgressEditor
				projectId={project.id}
				mode="plan"
				contracts={contracts}
				months={months}
				closedPeriods={closedPeriods}
				canEdit={canManageFinance}
				roleLabel={roleLabel(effectiveRole as any) || effectiveRole}
				onSaved={handleSaved}
			/>
		</div>
		<div class={progressTab === 'realization' ? '' : 'hidden'}>
			<ProgressEditor
				projectId={project.id}
				mode="realization"
				contracts={contracts}
				months={months}
				closedPeriods={closedPeriods}
				canEdit={canManageFinance}
				roleLabel={roleLabel(effectiveRole as any) || effectiveRole}
				onSaved={handleSaved}
			/>
		</div>
	</section>

	<!-- 4. Grafik -->
	<section class="grid gap-4 xl:grid-cols-2" aria-label="Grafik arus kas dan progres">
		<Card title="Arus Kas Proyek" subtitle="Perbandingan rencana dan realisasi cash in/out, termasuk saldo kumulatif.">
			<CashFlowChart
				labels={months.map((m: any) => periodLabel(m.periodYear, m.periodMonth))}
				ariaLabel={`Grafik arus kas proyek ${project.name} selama ${months.length} bulan.`}
				emptyText="Belum ada data arus kas untuk digambarkan."
				series={[
					{ label: 'Cash In Rencana', data: months.map((m: any) => Number(m.totalCashIn)), color: '#10b981' },
					{ label: 'Cash Out Rencana', data: months.map((m: any) => Number(m.totalCashOut)), color: '#fb7185' },
					{ label: 'Cash In Realisasi', data: months.map((m: any) => Number(m.cashInRealized ?? 0)), color: '#34d399' },
					{ label: 'Cash Out Realisasi', data: months.map((m: any) => Number(m.cashOutRealized ?? 0)), color: '#f87171' },
					{ label: 'Saldo Proyeksi', data: months.map((m: any) => Number(m.cumulativeCashBalance)), color: '#4f46e5', kind: 'line' },
					{ label: 'Saldo Realisasi', data: months.map((m: any) => Number(m.cumulativeCashBalanceRealized ?? 0)), color: '#64748b', kind: 'line' },
				]} />
		</Card>
		<Card title="Kurva Progres Kumulatif" subtitle="Progres rencana kumulatif per kontrak. Garis membantu melihat laju rencana.">
			<CashFlowChart
				labels={months.map((m: any) => periodLabel(m.periodYear, m.periodMonth))}
				ariaLabel={`Grafik progres kumulatif proyek ${project.name} selama ${months.length} bulan.`}
				emptyText="Belum ada data progres untuk digambarkan."
				series={progressSeries()} />
		</Card>
	</section>

	<!-- 5. Detail analisis (collapsible) -->
	<section class="space-y-4" aria-label="Detail analisis cash flow">
		<div>
			<h2 class="text-xl font-semibold text-slate-900">Detail analisis</h2>
			<p class="mt-1 text-sm text-slate-600">Buka bagian yang Anda butuhkan. Tabel besar disembunyikan agar halaman tetap ringan.</p>
		</div>

		<details class="group rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]" open>
			<summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden sm:px-6">
				<div>
					<h3 class="text-base font-semibold text-slate-900">Matriks Cash Flow Bulanan (Rencana)</h3>
					<p class="mt-1 text-sm text-slate-600">Cash in dari termin kontrak, cash out dari jadwal pembayaran PO.</p>
				</div>
				<span class="flex items-center gap-2 text-sm font-medium text-slate-500">Buka/tutup <ChevronDownIcon class="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" /></span>
			</summary>
			<div class="border-t border-slate-100 px-5 py-5 sm:px-6">
				<div class="mb-4 flex flex-wrap items-center gap-2">
					<Badge tone="info" dot>Mode: Rencana</Badge>
					<Badge tone="slate">{months.length} bulan</Badge>
					{#if hasDeficit}<Badge tone="danger" dot>Defisit</Badge>{/if}
				</div>
				{#if months.length === 0}
					<EmptyState title="Belum ada data arus kas" description="Belum ada jadwal pembayaran PO. Tambahkan item PO pada tab Schedule MOS & Pengadaan agar jadwal DP dan pelunasan terbentuk." />
				{:else}
					<div class="matrix-scroll max-h-[560px] rounded-xl border border-slate-200">
						<table class="w-full min-w-[820px] text-left text-sm">
							<caption class="sr-only">Matriks cash flow bulanan proyek</caption>
							<thead>
								<tr class="border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
									<th scope="col" class="sticky-col px-4 py-3">Komponen / Periode</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}<th scope="col" class="px-3 py-3 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}
									<th scope="col" class="px-3 py-3 text-right">Total</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100 [&_td]:px-3 [&_td]:py-3">
								{#each contracts as c (c.contractId)}
									<tr class="bg-white hover:bg-indigo-50/30">
										<th scope="row" class="sticky-col px-4 py-3 text-left font-medium text-slate-800">
											<div class="flex items-center gap-2">
												<StatusBadge kind="po" value={c.contractType ?? 'UTAMA'} />
												<span>{c.contractName}</span>
											</div>
										</th>
										{#each months as m (periodKey(m.periodYear, m.periodMonth))}
											<td class="num text-right text-emerald-700 {contractMonth(c, m.periodYear, m.periodMonth)?.isCumulativeDeficit ? 'deficit-cell' : ''}">{contractMonth(c, m.periodYear, m.periodMonth)?.totalCashIn && Number(contractMonth(c, m.periodYear, m.periodMonth)?.totalCashIn) !== 0 ? formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.totalCashIn) : '—'}</td>
										{/each}
										<td class="num text-right font-semibold text-emerald-700">{formatCurrency(c.totalCashIn)}</td>
									</tr>
								{/each}
								<tr class="bg-emerald-50/70 font-semibold">
									<th scope="row" class="sticky-col bg-emerald-50/70 px-4 py-3 text-left text-emerald-900">Total Cash In</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}<td class="num text-right text-emerald-800">{formatCurrency(m.totalCashIn)}</td>{/each}
									<td class="num text-right text-emerald-900">{formatCurrency(cashFlow?.totals?.totalCashIn ?? '0')}</td>
								</tr>
								{#each items as it (it.purchaseOrderItemId)}
									<tr class="bg-white hover:bg-indigo-50/30">
										<th scope="row" class="sticky-col px-4 py-3 text-left font-medium text-slate-800">
											<div class="flex items-center gap-2">
												<span class="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded ring-1 ring-slate-200">{it.itemCode}</span>
												<span>{it.description}</span>
											</div>
										</th>
										{#each months as m (periodKey(m.periodYear, m.periodMonth))}
											<td class="num text-right {itemPeriod(it, m.periodYear, m.periodMonth)?.isLocked ? 'text-slate-400' : ''} {itemPeriod(it, m.periodYear, m.periodMonth)?.isCumulativeDeficit ? 'deficit-cell' : ''}">
												{#if itemPeriod(it, m.periodYear, m.periodMonth)}
													<span class="inline-flex items-center gap-1.5"><StatusBadge kind="term" value={itemPeriod(it, m.periodYear, m.periodMonth).termStatus ?? 'BELUM_BAYAR'} /> {formatCurrency(itemPeriod(it, m.periodYear, m.periodMonth).amount)}</span>
												{:else}—{/if}
											</td>
										{/each}
										<td class="num text-right font-semibold text-rose-700">{formatCurrency(it.periods?.reduce((a: number, p: any) => a + Number(p.amount ?? 0), 0) ?? 0)}</td>
									</tr>
								{/each}
								{#if items.length === 0}
									<tr><td colspan={months.length + 2} class="px-4 py-8 text-center text-slate-500">Belum ada jadwal pembayaran PO. Tambahkan item PO pada tab Schedule MOS &amp; Pengadaan agar jadwal DP dan pelunasan terbentuk.</td></tr>
								{/if}
								<tr class="bg-rose-50/70 font-semibold">
									<th scope="row" class="sticky-col bg-rose-50/70 px-4 py-3 text-left text-rose-900">Total Cash Out</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}<td class="num text-right text-rose-800">{formatCurrency(m.totalCashOut)}</td>{/each}
									<td class="num text-right text-rose-900">{formatCurrency(cashFlow?.totals?.totalCashOut ?? '0')}</td>
								</tr>
								<tr class="bg-slate-50 font-semibold">
									<th scope="row" class="sticky-col bg-slate-50 px-4 py-3 text-left text-slate-900">Nett Cash Flow</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}
										<td class="num text-right {Number(m.nettCashFlow) < 0 ? 'deficit-cell text-rose-700' : 'text-slate-900'}">{formatCurrency(m.nettCashFlow)}</td>
									{/each}
									<td class="num text-right text-slate-900">{formatCurrency(cashFlow?.totals?.totalNettCashFlow ?? '0')}</td>
								</tr>
								<tr class="bg-slate-50 font-semibold">
									<th scope="row" class="sticky-col bg-slate-50 px-4 py-3 text-left text-slate-900">Saldo Kumulatif (Proyeksi)</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}
										<td class="num text-right {m.isCumulativeDeficit ? 'deficit-cell' : 'text-slate-900'}">{formatCurrency(m.cumulativeCashBalance)}</td>
									{/each}
									<td class="num text-right text-slate-900">{formatCurrency(cashFlow?.totals?.closingCashBalance ?? '0')}</td>
								</tr>
							</tbody>
						</table>
					</div>
				{/if}
			</div>
		</details>

		<details class="group rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
			<summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden sm:px-6">
				<div>
					<h3 class="text-base font-semibold text-slate-900">Matriks Cash Flow Bulanan (Realisasi)</h3>
					<p class="mt-1 text-sm text-slate-600">Cash in dari realisasi progres kumulatif, cash out dari termin PO berstatus LUNAS.</p>
				</div>
				<span class="flex items-center gap-2 text-sm font-medium text-slate-500">Buka/tutup <ChevronDownIcon class="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" /></span>
			</summary>
			<div class="border-t border-slate-100 px-5 py-5 sm:px-6">
				<div class="matrix-scroll max-h-[560px] rounded-xl border border-slate-200">
					<table class="w-full min-w-[820px] text-left text-sm">
						<caption class="sr-only">Matriks cash flow realisasi bulanan proyek</caption>
						<thead>
							<tr class="border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
								<th scope="col" class="sticky-col px-4 py-3">Komponen / Periode</th>
								{#each months as m (periodKey(m.periodYear, m.periodMonth))}<th scope="col" class="px-3 py-3 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}
								<th scope="col" class="px-3 py-3 text-right">Total</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-100 [&_td]:px-3 [&_td]:py-3">
							{#each contracts as c (c.contractId)}
								<tr class="bg-white hover:bg-indigo-50/30">
									<th scope="row" class="sticky-col px-4 py-3 text-left font-medium text-slate-800">{c.contractName} (Realisasi)</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}
										<td class="num text-right text-emerald-700">{fmtOrDash(contractMonth(c, m.periodYear, m.periodMonth)?.realizedCashIn)}</td>
									{/each}
									<td class="num text-right font-semibold text-emerald-700">{formatCurrency(c.totalRealizedCashIn ?? '0')}</td>
								</tr>
							{/each}
							<tr class="bg-emerald-50/70 font-semibold">
								<th scope="row" class="sticky-col bg-emerald-50/70 px-4 py-3 text-left text-emerald-900">Total Cash In Realisasi</th>
								{#each months as m (periodKey(m.periodYear, m.periodMonth))}<td class="num text-right text-emerald-800">{formatCurrency(m.cashInRealized ?? '0')}</td>{/each}
								<td class="num text-right text-emerald-900">{formatCurrency(cashFlow?.totals?.totalCashInRealized ?? '0')}</td>
							</tr>
							{#each items as it (it.purchaseOrderItemId)}
								<tr class="bg-white hover:bg-indigo-50/30">
									<th scope="row" class="sticky-col px-4 py-3 text-left font-medium text-slate-800">{it.itemCode} — {it.description} (Realisasi)</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}
										<td class="num text-right">{itemPeriod(it, m.periodYear, m.periodMonth)?.isPaid ? formatCurrency(itemPeriod(it, m.periodYear, m.periodMonth).amount) : '—'}</td>
									{/each}
									<td class="num text-right font-semibold text-rose-700">{formatCurrency(it.periods?.filter((p: any) => p.isPaid).reduce((a: number, p: any) => a + Number(p.amount ?? 0), 0) ?? 0)}</td>
								</tr>
							{/each}
							{#if items.length === 0}
								<tr><td colspan={months.length + 2} class="px-4 py-8 text-center text-slate-500">Belum ada jadwal pembayaran PO.</td></tr>
							{/if}
						</tbody>
					</table>
				</div>
			</div>
		</details>

		<details class="group rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
			<summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden sm:px-6">
				<div>
					<h3 class="text-base font-semibold text-slate-900">Rincian Cash In per Kontrak</h3>
					<p class="mt-1 text-sm text-slate-600">Nilai bruto, potongan DP, retensi, netto, dan cash in per periode.</p>
				</div>
				<span class="flex items-center gap-2 text-sm font-medium text-slate-500">Buka/tutup <ChevronDownIcon class="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" /></span>
			</summary>
			<div class="border-t border-slate-100 px-5 py-5 sm:px-6">
				{#if contracts.length === 0}
					<EmptyState title="Belum ada kontrak" description="Tambahkan kontrak pada tab Master Kontrak & Lead-Time." />
				{:else}
					<div class="matrix-scroll max-h-[560px] rounded-xl border border-slate-200">
						<table class="w-full min-w-[1000px] text-left text-sm">
							<caption class="sr-only">Rincian cash in per kontrak dan periode</caption>
							<thead>
								<tr class="border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
									<th scope="col" class="sticky-col px-4 py-3">Kontrak / Periode</th>
									<th scope="col" class="px-3 py-3 text-right">% Progres</th>
									<th scope="col" class="px-3 py-3 text-right">Bruto</th>
									<th scope="col" class="px-3 py-3 text-right">Pot. DP</th>
									<th scope="col" class="px-3 py-3 text-right">Retensi</th>
									<th scope="col" class="px-3 py-3 text-right">Netto</th>
									<th scope="col" class="px-3 py-3 text-right">Cash In</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100 [&_td]:px-3 [&_td]:py-3">
								{#each contracts as c (c.contractId)}
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}
										<tr class="bg-white hover:bg-indigo-50/30">
											<td class="sticky-col px-4 py-3">
												<div class="flex items-center gap-2"><StatusBadge kind="po" value={c.contractType ?? 'UTAMA'} /><span class="font-medium text-slate-800">{c.contractName}</span><span class="text-slate-500">— {periodLabel(m.periodYear, m.periodMonth)}</span></div>
											</td>
											<td class="num text-right">{contractMonth(c, m.periodYear, m.periodMonth)?.cumulativeProgress ?? '—'}</td>
											<td class="num text-right">{formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.grossProgressAmount ?? '0')}</td>
											<td class="num text-right">{formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.dpRecoveryAmount ?? '0')}</td>
											<td class="num text-right">{formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.retentionAmount ?? '0')}</td>
											<td class="num text-right">{formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.netProgressAmount ?? '0')}</td>
											<td class="num text-right font-medium text-emerald-700">{formatCurrency(contractMonth(c, m.periodYear, m.periodMonth)?.totalCashIn ?? '0')}</td>
										</tr>
									{/each}
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</div>
		</details>

		<details class="group rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
			<summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden sm:px-6">
				<div>
					<h3 class="text-base font-semibold text-slate-900">Rincian Cash Out per Item PO</h3>
					<p class="mt-1 text-sm text-slate-600">Termin PO, tanggal efektif, dan status pembayaran.</p>
				</div>
				<span class="flex items-center gap-2 text-sm font-medium text-slate-500">Buka/tutup <ChevronDownIcon class="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" /></span>
			</summary>
			<div class="border-t border-slate-100 px-5 py-5 sm:px-6">
				{#if items.length === 0}
					<EmptyState title="Belum ada jadwal pembayaran" description="Buat item PO dengan target MOS agar jadwal DP dan pelunasan terbentuk." />
				{:else}
					<div class="matrix-scroll max-h-[560px] rounded-xl border border-slate-200">
						<table class="w-full min-w-[1100px] text-left text-sm">
							<caption class="sr-only">Rincian cash out per item PO</caption>
							<thead>
								<tr class="border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
									<th scope="col" class="sticky-col px-4 py-3">Item / Termin</th>
									{#each months as m (periodKey(m.periodYear, m.periodMonth))}<th scope="col" class="px-3 py-3 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100 [&_td]:px-3 [&_td]:py-3">
								{#each items as it (it.purchaseOrderItemId)}
									<tr class="bg-slate-50/70">
										<th scope="row" class="sticky-col bg-slate-50/70 px-4 py-3 text-left font-semibold text-slate-800">
											<div class="flex flex-wrap items-center gap-2">
												<span>{it.itemCode} — {it.description}</span>
												<StatusBadge kind="po" value={it.isForecast ? 'FORECAST' : 'RESMI'} />
												{#if it.mosTargetDate}<span class="text-xs font-normal text-slate-500">MOS: {formatDate(it.mosTargetDate)}</span>{/if}
											</div>
										</th>
										{#each months as m (periodKey(m.periodYear, m.periodMonth))}
											<td class="num text-right">{#if itemPeriod(it, m.periodYear, m.periodMonth)}<span class="inline-flex items-center gap-1.5"><StatusBadge kind="term" value={itemPeriod(it, m.periodYear, m.periodMonth).termStatus ?? 'BELUM_BAYAR'} /> {formatCurrency(itemPeriod(it, m.periodYear, m.periodMonth).amount)}</span>{:else}—{/if}</td>
										{/each}
									</tr>
									{#each (it.periods ?? []) as term (term.scheduleId ?? `${term.label}-${term.periodYear}-${term.periodMonth}`)}
										<tr class="bg-white hover:bg-indigo-50/30">
											<td class="sticky-col px-4 py-3 text-left text-sm">
												<div class="flex flex-wrap items-center gap-2">
													<span class="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded ring-1 ring-slate-200">{term.label}</span>
													<StatusBadge kind="term" value={term.termStatus ?? 'BELUM_BAYAR'} />
													<span class="text-slate-600">{PO_PAYMENT_METHOD_LABELS[term.paymentMethod ?? 'TRANSFER'] ?? term.paymentMethod}</span>
													{#if term.effectiveDate}<span class="text-slate-500">{formatDate(term.effectiveDate)}</span>{/if}
												</div>
											</td>
											{#each months as m (periodKey(m.periodYear, m.periodMonth))}
												<td class="num text-right">{term.periodYear === m.periodYear && term.periodMonth === m.periodMonth ? formatCurrency(term.amount) : '—'}</td>
											{/each}
										</tr>
									{/each}
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</div>
		</details>
	</section>
</div>

{#if termAction.open && termAction.term}
	<TermActionDialog bind:open={termAction.open} term={termAction.term} onSuccess={async () => { termAction.open = false; termAction.term = null; await invalidateAll(); }} />
{/if}
