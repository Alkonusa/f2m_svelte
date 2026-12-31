<script lang="ts">
  import Decimal from 'decimal.js';
  import { tick } from 'svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import { apiRequest, errorMessage, fieldErrorMap } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { formatCurrency } from '$lib/format';
  import { canManageProcurement, canEditMos as roleCanEditMos, PO_PAYMENT_METHOD_LABELS, PO_PAYMENT_TERM_STATUS_LABELS } from '$lib/roles';
  import { canonicalTermLabel, termKindFromLabel, type PoTermKind } from '$lib/core/engine/paymentTerms';

  type Basis = 'pct' | 'amt';

  interface Term {
    clientKey: string;
    id?: string;
    /** Jenis termin (dropdown terpisah dari metode pembayaran). */
    termKind: PoTermKind;
    /** Label bebas — hanya dipakai bila termKind === 'LAINNYA'. */
    label: string;
    percentage?: string;
    amount?: string;
    plannedDate?: string;
    paymentMethod: string;
    status?: string;
    notes?: string;
    locked?: boolean;
  }

  let { open = $bindable(false), projectId, budgetItemId, poId, po, itemCode, role = '', onClose, onSuccess }: {
    open?: boolean; projectId: string; budgetItemId: string; poId?: string; po?: Record<string, any> | null;
    itemCode?: string; role?: string; onClose: () => void; onSuccess: () => void;
  } = $props();

  const canManage = $derived(canManageProcurement(role));
  const canEditMos = $derived(roleCanEditMos(role));

  let keySeq = 0;
  function nextKey(): string { return `tmp-${++keySeq}`; }
  function makeTerm(partial: Partial<Term> = {}): Term {
    return { clientKey: nextKey(), termKind: 'TERMIN', label: '', percentage: '', plannedDate: '', paymentMethod: 'TRANSFER', notes: '', ...partial };
  }
  function defaultTerms(): Term[] {
    return [
      makeTerm({ termKind: 'DP', percentage: '30' }),
      makeTerm({ termKind: 'PELUNASAN', percentage: '40' }),
      makeTerm({ termKind: 'TERMIN', percentage: '30' }),
    ];
  }
  function hasText(value: unknown): boolean {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }
  function parseNum(value: unknown): Decimal | null {
    const text = String(value ?? '').trim();
    if (!/^\d{1,15}(\.\d{1,6})?$/u.test(text)) return null;
    try { return new Decimal(text); } catch { return null; }
  }
  function isSettled(term: Term): boolean {
    return term.status === 'LUNAS' || term.status === 'GIRO_BEREDAR';
  }
  /** Label tampilan kanonik berdasarkan urutan kemunculan jenis TERMIN. */
  function displayLabel(term: Term, index: number): string {
    if (term.termKind === 'LAINNYA') return term.label.trim() || '—';
    const seq = terms.slice(0, index + 1).filter((t) => t.termKind === 'TERMIN').length;
    return canonicalTermLabel(term.termKind, seq, term.label);
  }
  function kindUsedElsewhere(kind: PoTermKind, selfKey: string): boolean {
    return (kind === 'DP' || kind === 'PELUNASAN') && terms.some((t) => t.clientKey !== selfKey && t.termKind === kind);
  }

  let loading = $state(false);
  let globalError = $state('');
  let fieldErrors = $state<Record<string, string>>({});
  let form = $state({ poNumber: '', isForecast: true, brand: '', supplierName: '', poValue: '', mosTargetDate: '' });
  let terms = $state<Term[]>([]);
  let basis = $state<Basis>('pct');
  let loadedKey: string | null = null;

  const dialogTitle = $derived(!poId ? 'Tambah PO + Termin' : canManage ? 'Ubah PO + Termin' : 'Atur Target MOS');
  const dialogDescription = $derived(
    !poId
      ? 'Membuat PO baru beserta termin pembayarannya. Pilih jenis termin (DP/Pelunasan/Termin) dan metode pembayaran (Transfer/Giro/Tunai) secara terpisah.'
      : canManage
        ? 'Mengubah PO dan seluruh terminnya dalam satu kali simpan. Termin yang sudah LUNAS pada periode tertutup terkunci dan tidak dapat diubah.'
        : 'Menyesuaikan tanggal target material siap (MOS). Hubungi Purchasing untuk perubahan nilai atau termin.',
  );

  const poValueLocked = $derived(terms.some((t) => t.locked));
  const poValueNum = $derived(parseNum(form.poValue));

  const termValue = (term: Term): Decimal | null =>
    parseNum(basis === 'pct' ? term.percentage : term.amount);

  const balance = $derived.by(() => {
    const poValue = poValueNum ?? new Decimal(0);
    let total = new Decimal(0);
    let allValuesValid = terms.length > 0;
    for (const term of terms) {
      const v = termValue(term);
      if (v === null || v.lte(0) || (basis === 'pct' && v.gt(100))) allValuesValid = false;
      else total = total.plus(v);
    }
    const remaining = basis === 'pct' ? new Decimal(100).minus(total) : poValue.minus(total);
    const balanced = allValuesValid && (basis === 'pct'
      ? remaining.abs().lte(new Decimal('0.0001'))
      : remaining.isZero());
    return {
      total, remaining, balanced, allValuesValid,
      poValueValid: poValueNum !== null && poValueNum.gt(0),
      noTerms: terms.length === 0,
      tooMany: terms.length > 20,
    };
  });

  const termErrors = $derived.by(() => {
    const errors: Record<string, string> = {};
    const seenKinds = new Set<PoTermKind>();
    for (const term of terms) {
      const v = termValue(term);
      if (term.termKind === 'LAINNYA' && !hasText(term.label)) {
        errors[term.clientKey] = 'Label termin wajib diisi untuk jenis Lainnya.';
      } else if ((term.termKind === 'DP' || term.termKind === 'PELUNASAN') && seenKinds.has(term.termKind)) {
        errors[term.clientKey] = term.termKind === 'DP' ? 'Jenis DP hanya boleh satu kali dalam satu PO.' : 'Jenis Pelunasan hanya boleh satu kali dalam satu PO.';
      } else if (v === null) {
        errors[term.clientKey] = basis === 'pct' ? 'Persentase wajib diisi dengan angka yang valid.' : 'Nominal wajib diisi dengan angka yang valid.';
      } else if (v.lte(0)) {
        errors[term.clientKey] = 'Nilai termin harus lebih besar dari 0.';
      } else if (basis === 'pct' && v.gt(100)) {
        errors[term.clientKey] = 'Persentase maksimal 100%.';
      } else if (!isSettled(term) && !term.locked && !hasText(term.plannedDate)) {
        errors[term.clientKey] = 'Tanggal rencana bayar wajib diisi.';
      }
      if (term.termKind === 'DP' || term.termKind === 'PELUNASAN') seenKinds.add(term.termKind);
    }
    return errors;
  });

  const blocking = $derived(
    balance.noTerms || balance.tooMany || !balance.poValueValid || !balance.balanced ||
    Object.keys(termErrors).length > 0,
  );

  const blockingReasons = $derived.by(() => {
    const reasons: string[] = [];
    if (balance.noTerms) reasons.push('PO wajib memiliki minimal satu termin.');
    if (balance.tooMany) reasons.push('Maksimal 20 termin pembayaran dalam satu PO.');
    if (!balance.poValueValid) reasons.push('Isi Nilai PO yang valid (lebih dari 0) terlebih dahulu.');
    if (!balance.balanced && balance.allValuesValid && !balance.noTerms) {
      reasons.push(basis === 'pct'
        ? `Total persentase harus tepat 100% (saat ini ${balance.total.toFixed(2)}%, sisa ${balance.remaining.toFixed(2)}%).`
        : `Total nominal termin harus sama dengan Nilai PO (selisih ${formatCurrency(balance.remaining.abs().toString())}).`);
    }
    const first = Object.values(termErrors)[0];
    if (first) reasons.push(first);
    return reasons;
  });

  function load() {
    globalError = '';
    fieldErrors = {};

    if (!po) {
      form = { poNumber: '', isForecast: true, brand: '', supplierName: '', poValue: '', mosTargetDate: '' };
      basis = 'pct';
      terms = canManage ? defaultTerms() : [];
      return;
    }

    form = {
      poNumber: po.poNumber ?? '',
      isForecast: po.isForecast ?? true,
      brand: po.brand ?? '',
      supplierName: po.supplierName ?? '',
      poValue: po.poValue ?? '',
      mosTargetDate: po.mosTargetDate ?? '',
    };

    const existing: any[] = po.paymentTerms ?? [];
    const allPct = existing.length > 0 && existing.every((t) => hasText(t.percentage));
    basis = allPct ? 'pct' : 'amt';
    const poValue = parseNum(form.poValue) ?? new Decimal(0);

    terms = canManage
      ? existing.map((t: any): Term => {
          const pct = hasText(t.percentage) ? new Decimal(t.percentage) : null;
          const amt = hasText(t.amount)
            ? new Decimal(t.amount)
            : pct !== null ? poValue.times(pct).div(100) : null;
          return {
            clientKey: t.id,
            id: t.id,
            termKind: (t.termKind as PoTermKind) ?? termKindFromLabel(t.label ?? ''),
            label: t.label ?? '',
            percentage: allPct ? (pct ? pct.toString() : '') : undefined,
            amount: allPct ? undefined : (amt ? amt.toFixed(2) : ''),
            plannedDate: t.plannedDate ?? '',
            paymentMethod: t.paymentMethod ?? 'TRANSFER',
            status: t.status,
            notes: t.notes ?? '',
            locked: !!t.locked,
          };
        })
      : [];
  }

  $effect(() => {
    const key = open ? (po?.id ?? `new:${budgetItemId}`) : null;
    if (key === loadedKey) return;
    loadedKey = key;
    if (key === null) return;
    load();
  });

  function remainingExcluding(selfKey?: string): Decimal {
    const poValue = poValueNum ?? new Decimal(0);
    const others = terms
      .filter((t) => t.clientKey !== selfKey)
      .reduce((sum, t) => sum.plus(termValue(t) ?? new Decimal(0)), new Decimal(0));
    return (basis === 'pct' ? new Decimal(100) : poValue).minus(others);
  }

  function setTermValue(term: Term, value: string) {
    if (basis === 'pct') term.percentage = value;
    else term.amount = value;
  }

  function switchBasis(next: Basis) {
    if (next === basis) return;
    const poValue = poValueNum;
    if (poValue === null || poValue.lte(0)) {
      toast.error('Isi Nilai PO yang valid sebelum mengganti basis termin.');
      return;
    }
    for (const term of terms) {
      if (next === 'amt') {
        const pct = parseNum(term.percentage);
        term.amount = pct !== null ? poValue.times(pct).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2) : '';
        term.percentage = undefined;
      } else {
        const amt = parseNum(term.amount);
        term.percentage = amt !== null && poValue.gt(0)
          ? amt.div(poValue).times(100).toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toString()
          : '';
        term.amount = undefined;
      }
    }
    basis = next;
  }

  async function addTerm() {
    if (terms.length >= 20) { toast.error('Maksimal 20 termin dalam satu PO.'); return; }
    const remaining = remainingExcluding();
    if (remaining.lte(0)) {
      toast.error(basis === 'pct'
        ? 'Total persentase sudah 100%. Kurangi nilai termin lain sebelum menambah termin baru.'
        : 'Total nominal termin sudah sebesar Nilai PO. Kurangi nilai termin lain sebelum menambah termin baru.');
      return;
    }
    const term = makeTerm({
      termKind: 'TERMIN',
      percentage: basis === 'pct' ? remaining.toFixed(2) : undefined,
      amount: basis === 'amt' ? remaining.toFixed(2) : undefined,
    });
    terms = [...terms, term];
    await tick();
    document.getElementById(`term-date-${term.clientKey}`)?.focus();
  }

  function removeTerm(clientKey: string) {
    terms = terms.filter((t) => t.clientKey !== clientKey);
  }

  function fillRemaining(term: Term) {
    const remaining = remainingExcluding(term.clientKey);
    if (remaining.lte(0)) { toast.error('Tidak ada sisa nilai yang tersedia.'); return; }
    setTermValue(term, remaining.toFixed(2));
  }

  function distributeEven() {
    const n = terms.length;
    if (!n) return;
    if (basis === 'pct') {
      const base = new Decimal(100).div(n).toDecimalPlaces(2, Decimal.ROUND_DOWN);
      const last = new Decimal(100).minus(base.times(n - 1));
      terms.forEach((t, i) => { t.percentage = (i === n - 1 ? last : base).toFixed(2); });
    } else {
      const total = parseNum(form.poValue);
      if (total === null || total.lte(0)) { toast.error('Isi Nilai PO yang valid sebelum distribusi.'); return; }
      const base = total.div(n).toDecimalPlaces(2, Decimal.ROUND_DOWN);
      const last = total.minus(base.times(n - 1));
      terms.forEach((t, i) => { t.amount = (i === n - 1 ? last : base).toFixed(2); });
    }
  }

  function toTermPayload(term: Term, index: number) {
    return {
      ...(term.id ? { id: term.id } : {}),
      termKind: term.termKind,
      label: displayLabel(term, index),
      sortOrder: index + 1,
      percentage: basis === 'pct' ? String(term.percentage ?? '').trim() : null,
      amount: basis === 'amt' ? String(term.amount ?? '').trim() : null,
      plannedDate: hasText(term.plannedDate) ? String(term.plannedDate).trim() : null,
      paymentMethod: term.paymentMethod ?? 'TRANSFER',
      notes: hasText(term.notes) ? String(term.notes).trim() : null,
    };
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    globalError = '';
    fieldErrors = {};

    if (canManage && blocking) {
      globalError = 'Periksa kembali data termin yang ditandai di bawah ini, lalu coba simpan lagi.';
      await tick();
      const firstKey = Object.keys(termErrors)[0];
      const target = firstKey
        ? document.getElementById(`term-date-${firstKey}`)
        : document.getElementById('po-term-alert');
      target?.scrollIntoView({ block: 'center' });
      if (firstKey) document.getElementById(`term-date-${firstKey}`)?.focus();
      return;
    }

    loading = true;
    try {
      if (!canManage) {
        await apiRequest(`/api/projects/${projectId}/procurement/${poId}`, {
          method: 'PATCH',
          body: JSON.stringify({ id: poId, mosTargetDate: form.mosTargetDate.trim() || null }),
        });
        toast.success('Target MOS diperbarui.');
        onSuccess();
        return;
      }

      const poPayload: Record<string, unknown> = {
        poNumber: form.poNumber.trim() || null,
        isForecast: form.isForecast,
        brand: form.brand.trim() || null,
        supplierName: form.supplierName.trim() || null,
        poValue: form.poValue.trim(),
      };
      if (canEditMos) poPayload.mosTargetDate = form.mosTargetDate.trim() || null;

      if (poId) {
        // Satu request atomik: PO + seluruh termin disimpan dalam satu transaksi server.
        await apiRequest(`/api/projects/${projectId}/procurement/${poId}`, {
          method: 'PUT',
          body: JSON.stringify({ ...poPayload, paymentTerms: terms.map((t, i) => toTermPayload(t, i)) }),
        });
        toast.success('PO diperbarui.');
      } else {
        await apiRequest(`/api/projects/${projectId}/procurement`, {
          method: 'POST',
          body: JSON.stringify({ entity: 'purchaseOrder', payload: { ...poPayload, budgetItemId, paymentTerms: terms.map((t, i) => toTermPayload(t, i)) } }),
        });
        toast.success('PO ditambahkan.');
      }

      onSuccess();
    } catch (err) {
      fieldErrors = fieldErrorMap(err);
      globalError = errorMessage(err);
      toast.error(globalError);
    } finally {
      loading = false;
    }
  }
</script>

<Modal bind:open title={dialogTitle} description={dialogDescription} size="lg" busy={loading} onclose={onClose}>
  <form id="form-po" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal menyimpan PO">{globalError}</Alert>{/if}
    {#if itemCode}<p class="text-xs text-slate-500">Item anggaran: <span class="font-mono">{itemCode}</span></p>{/if}

    {#if canManage}
      <Field label="Status PO" required htmlFor="po-status">
        <Select id="po-status" bind:value={() => String(form.isForecast), (v) => (form.isForecast = v === 'true')}>
          <option value="true">FORECAST (estimasi)</option>
          <option value="false">PO RESMI (bernomor)</option>
        </Select>
      </Field>
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Nomor PO" htmlFor="po-num" error={fieldErrors.poNumber}>
          <Input id="po-num" bind:value={form.poNumber} placeholder="PO/F2M/2026/001" />
        </Field>
        <Field label="Merk / Brand" htmlFor="po-brand" error={fieldErrors.brand}>
          <Input id="po-brand" bind:value={form.brand} />
        </Field>
        <Field label="Supplier" htmlFor="po-sup" error={fieldErrors.supplierName}>
          <Input id="po-sup" bind:value={form.supplierName} />
        </Field>
        <Field
          label="Nilai PO (Rp)"
          required
          htmlFor="po-val"
          error={fieldErrors.poValue}
          hint={poValueLocked ? 'Nilai PO terkunci karena ada termin LUNAS pada periode tertutup.' : 'Angka tanpa pemisah ribuan, maksimal 2 desimal.'}
        >
          <Input id="po-val" required inputmode="decimal" bind:value={form.poValue} placeholder="1000000000" disabled={poValueLocked} />
        </Field>
        {#if canEditMos}
          <Field label="Target MOS" htmlFor="po-mos" error={fieldErrors.mosTargetDate}>
            <Input id="po-mos" type="date" bind:value={form.mosTargetDate} />
          </Field>
        {/if}
      </div>

      <div class="mt-2 mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-slate-900">Termin Pembayaran</h3>
        <div class="flex items-center gap-2">
          <Field label="" htmlFor="term-basis">
            <Select id="term-basis" value={basis} onchange={(e) => switchBasis((e.currentTarget as HTMLSelectElement).value as Basis)}>
              <option value="pct">Basis: Persentase</option>
              <option value="amt">Basis: Nominal</option>
            </Select>
          </Field>
          {#if balance.balanced && Object.keys(termErrors).length === 0}
            <Badge tone="success" dot>Seimbang</Badge>
          {:else}
            <Badge tone="danger">Belum lengkap</Badge>
          {/if}
        </div>
      </div>

      <p class="text-xs text-slate-500">
        Jenis termin (DP/Pelunasan/Termin) menentukan urutan tahap pembayaran, sedangkan metode
        (Transfer/Giro/Tunai) menentukan instrumennya — keduanya dipilih terpisah pada tiap baris.
      </p>

      {#if blockingReasons.length}
        <div id="po-term-alert" tabindex="-1">
          <Alert tone="warning" title="Termin belum siap disimpan">
            <ul class="mt-1 ml-4 list-disc space-y-0.5 text-sm">
              {#each blockingReasons as reason (reason)}<li>{reason}</li>{/each}
            </ul>
          </Alert>
        </div>
      {/if}

      <dl class="grid grid-cols-3 gap-2 text-center text-xs">
        <div class="rounded-lg bg-slate-50 px-2 py-1.5 ring-1 ring-slate-200">
          <dt class="text-slate-500">Terbagi</dt>
          <dd class="num font-semibold text-slate-900">{basis === 'pct' ? `${balance.total.toFixed(2)}%` : formatCurrency(balance.total.toString())}</dd>
        </div>
        <div class="rounded-lg bg-slate-50 px-2 py-1.5 ring-1 ring-slate-200">
          <dt class="text-slate-500">Sisa</dt>
          <dd class="num font-semibold {balance.remaining.isZero() ? 'text-emerald-700' : 'text-rose-600'}">{basis === 'pct' ? `${balance.remaining.toFixed(2)}%` : formatCurrency(balance.remaining.toString())}</dd>
        </div>
        <div class="rounded-lg bg-slate-50 px-2 py-1.5 ring-1 ring-slate-200">
          <dt class="text-slate-500">Nilai PO</dt>
          <dd class="num font-semibold text-slate-900">{formatCurrency((poValueNum ?? 0).toString())}</dd>
        </div>
      </dl>

      <div class="space-y-2 border-t border-slate-100 pt-2">
        {#each terms as term, i (term.clientKey)}
          <div class="rounded-lg border border-slate-200 p-3 {term.locked ? 'bg-slate-100/70' : 'bg-slate-50/50'}">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="font-medium text-slate-900">{displayLabel(term, i)}</span>
              {#if term.status}<Badge tone="slate">{PO_PAYMENT_TERM_STATUS_LABELS[term.status] ?? term.status}</Badge>{/if}
              {#if term.locked}<Badge tone="warning" title="Termin LUNAS pada periode tertutup tidak dapat diubah atau dihapus.">🔒 Terkunci</Badge>{/if}
              <span class="ml-auto flex gap-1.5">
                {#if !term.locked}
                  <Button type="button" variant="ghost" size="sm" onclick={() => fillRemaining(term)}>Isi sisa</Button>
                  <Button type="button" variant="ghost" size="sm" class="text-rose-600" onclick={() => removeTerm(term.clientKey)}>Hapus</Button>
                {/if}
              </span>
            </div>
            <fieldset disabled={term.locked} class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Jenis Termin" required htmlFor={`term-kind-${term.clientKey}`}>
                <Select id={`term-kind-${term.clientKey}`} value={term.termKind} onchange={(e) => (term.termKind = (e.currentTarget as HTMLSelectElement).value as PoTermKind)}>
                  <option value="DP" disabled={kindUsedElsewhere('DP', term.clientKey)}>DP</option>
                  <option value="PELUNASAN" disabled={kindUsedElsewhere('PELUNASAN', term.clientKey)}>Pelunasan</option>
                  <option value="TERMIN">Termin</option>
                  <option value="LAINNYA">Lainnya (label bebas)</option>
                </Select>
              </Field>
              {#if term.termKind === 'LAINNYA'}
                <Input id={`term-label-${term.clientKey}`} label="Label bebas" required bind:value={term.label} placeholder="mis. On Site / MOS" error={termErrors[term.clientKey]} />
              {:else}
                <Input id={`term-label-${term.clientKey}`} label="Label" value={displayLabel(term, i)} disabled ariaLabel="Label termin otomatis" />
              {/if}
              <Input
                id={`term-value-${term.clientKey}`}
                label={basis === 'pct' ? 'Persentase (%)' : 'Nominal (Rp)'}
                required
                inputmode="decimal"
                placeholder={basis === 'pct' ? 'mis. 30' : 'mis. 300000000'}
                bind:value={() => (basis === 'pct' ? (term.percentage ?? '') : (term.amount ?? '')), (v: string) => setTermValue(term, v)}
              />
              <Field label="Metode Pembayaran" required htmlFor={`term-meth-${term.clientKey}`}>
                <Select id={`term-meth-${term.clientKey}`} bind:value={term.paymentMethod} disabled={term.status === 'GIRO_BEREDAR'}>
                  <option value="TRANSFER">{PO_PAYMENT_METHOD_LABELS.TRANSFER}</option>
                  <option value="GIRO">{PO_PAYMENT_METHOD_LABELS.GIRO}</option>
                  <option value="CASH">{PO_PAYMENT_METHOD_LABELS.CASH}</option>
                </Select>
              </Field>
              <Input
                id={`term-date-${term.clientKey}`}
                label="Rencana Bayar"
                type="date"
                required={!isSettled(term)}
                bind:value={term.plannedDate}
                hint={isSettled(term) ? 'Sudah terjadwal/terbayar — tanggal rencana tidak wajib.' : undefined}
              />
              <Input id={`term-notes-${term.clientKey}`} label="Catatan" bind:value={term.notes} maxlength={300} placeholder="Opsional" />
            </fieldset>
            {#if termErrors[term.clientKey]}
              <p class="mt-1.5 text-xs font-medium text-rose-600" role="alert">{termErrors[term.clientKey]}</p>
            {/if}
            {#if term.status === 'GIRO_BEREDAR'}
              <p class="mt-1 text-xs text-slate-500">Giro sedang beredar: metode pembayaran terkunci pada Giro sampai dicairkan.</p>
            {/if}
          </div>
        {/each}
        <div class="flex flex-wrap gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onclick={addTerm} disabled={terms.length >= 20}>＋ Tambah Termin</Button>
          <Button type="button" variant="ghost" size="sm" onclick={distributeEven} disabled={!terms.length}>Distribusi Rata</Button>
        </div>
      </div>
    {:else}
      <div class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
        <dl class="grid gap-1 sm:grid-cols-2">
          <div><dt class="text-xs text-slate-500">Nomor PO</dt><dd class="font-mono">{po?.poNumber ?? 'tanpa nomor'}</dd></div>
          <div><dt class="text-xs text-slate-500">Supplier</dt><dd>{po?.supplierName ?? '—'}</dd></div>
          <div><dt class="text-xs text-slate-500">Nilai PO</dt><dd class="num">{formatCurrency(po?.poValue)}</dd></div>
          <div><dt class="text-xs text-slate-500">Target MOS saat ini</dt><dd class="num">{po?.mosTargetDate ?? '—'}</dd></div>
        </dl>
      </div>
      <Field label="Target MOS" required htmlFor="po-mos" error={fieldErrors.mosTargetDate} hint="Tanggal material siap di lokasi.">
        <Input id="po-mos" type="date" bind:value={form.mosTargetDate} />
      </Field>
    {/if}
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-po" loading={loading}>Simpan</Button>
  {/snippet}
</Modal>
