import type { ContractBilling } from '@prisma/client';
import Decimal from 'decimal.js';
import { addDays, differenceInCalendarDays, format } from 'date-fns';

import { db, withTransaction } from '../db';
import { ConflictError, NotFoundError, ValidationError } from '../errors';
import {
  assertFieldPermissions,
  authorizeProjectAccess,
  logActivity,
} from '../rbac';
import { decimalToMoneyString, decimalToPercentString } from '../serializers';
import {
  createContractBillingSchema,
  deleteContractBillingSchema,
  markContractBillingPaidSchema,
  type CreateContractBillingInput,
  type DeleteContractBillingInput,
  type MarkContractBillingPaidInput,
} from '../validation';
import { calculateBillingNettoAmount } from '../../core/engine';
import { buildBillingPeriodOptions, type BillingPeriodOption } from '../../core/engine/billingPeriods';
import { formatDatabaseDate, toDatabaseDate } from '../validation/dates';
import {
  getClosedPeriodKeys,
  isPeriodClosed,
  LOCKED_PERIOD_MESSAGE,
} from './periodLock';

export type ContractBillingStatusValue = 'DRAFT' | 'DIAJUKAN' | 'LUNAS';

export interface ContractBillingDTO {
  id: string;
  contractId: string;
  contractName: string;
  invoiceNumber: string;
  periodYear: number;
  periodMonth: number;
  submittedDate: string;
  dueDate: string;
  paidDate: string | null;
  amountNetto: string;
  billedProgressPct: string | null;
  status: ContractBillingStatusValue;
  notes: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

type BillingWithContract = ContractBilling & { contract: { name: string } };

function todayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

function isOverdue(billing: Pick<ContractBilling, 'status' | 'dueDate' | 'paidDate'>): boolean {
  if (billing.status !== 'DIAJUKAN' || billing.paidDate !== null) {
    return false;
  }

  return differenceInCalendarDays(billing.dueDate, new Date()) < 0;
}

function toBillingDto(billing: BillingWithContract): ContractBillingDTO {
  return {
    id: billing.id,
    contractId: billing.contractId,
    contractName: billing.contract.name,
    invoiceNumber: billing.invoiceNumber,
    periodYear: billing.periodYear,
    periodMonth: billing.periodMonth,
    submittedDate: formatDatabaseDate(billing.submittedDate) ?? '',
    dueDate: formatDatabaseDate(billing.dueDate) ?? '',
    paidDate: formatDatabaseDate(billing.paidDate),
    amountNetto: decimalToMoneyString(billing.amountNetto),
    billedProgressPct:
      billing.billedProgressPct === null
        ? null
        : decimalToPercentString(billing.billedProgressPct),
    status: billing.status,
    notes: billing.notes,
    isOverdue: isOverdue(billing),
    createdAt: billing.createdAt.toISOString(),
    updatedAt: billing.updatedAt.toISOString(),
  };
}

/** Membaca pasangan integer periode dari string `YYYY-MM-DD` tervalidasi. */
function periodFromIsoDate(value: string): { periodYear: number; periodMonth: number } {
  return {
    periodYear: Number(value.slice(0, 4)),
    periodMonth: Number(value.slice(5, 7)),
  };
}

export async function listContractBillings(
  userId: string,
  projectId: string,
): Promise<ContractBillingDTO[]> {
  await authorizeProjectAccess(userId, projectId, undefined, { mode: 'read' });

  const rows = await db.contractBilling.findMany({
    where: { contract: { projectId } },
    include: { contract: { select: { name: true } } },
    orderBy: [{ submittedDate: 'desc' }, { createdAt: 'desc' }],
  });

  return rows.map(toBillingDto);
}

export interface BillingPeriodOptionsDTO {
  projectCode: string;
  mainContract: {
    id: string;
    name: string;
    contractValue: string;
    dpPercentage: string;
    retentionPercentage: string;
  } | null;
  options: BillingPeriodOption[];
  error?: string;
}

/**
 * Opsi periode tagihan untuk form Ajukan Tagihan.
 * Periode hanya berasal dari realisasi progres kontrak UTAMA.
 */
export async function getBillingPeriodOptions(
  userId: string,
  projectId: string,
): Promise<BillingPeriodOptionsDTO> {
  const access = await authorizeProjectAccess(userId, projectId, undefined, { mode: 'read' });

  const [project, mainContracts, closedPeriodKeys] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      select: {
        code: true,
        cashFlowStartYear: true,
        cashFlowStartMonth: true,
        cashFlowEndYear: true,
        cashFlowEndMonth: true,
      },
    }),
    db.contract.findMany({
      where: { projectId, type: 'UTAMA' },
      select: {
        id: true,
        name: true,
        contractValue: true,
        dpPercentage: true,
        retentionPercentage: true,
        progressRealizations: {
          select: { periodYear: true, periodMonth: true, cumulativeProgress: true },
          orderBy: [{ periodYear: 'asc' }, { periodMonth: 'asc' }],
        },
        billings: {
          select: { periodYear: true, periodMonth: true, billedProgressPct: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    getClosedPeriodKeys(projectId),
  ]);

  if (!project) {
    throw new NotFoundError('Proyek tidak ditemukan.');
  }

  if (mainContracts.length === 0) {
    return {
      projectCode: project.code,
      mainContract: null,
      options: [],
      error: 'Kontrak UTAMA belum ditemukan. Tambahkan kontrak UTAMA terlebih dahulu.',
    };
  }

  if (mainContracts.length > 1) {
    return {
      projectCode: project.code,
      mainContract: null,
      options: [],
      error: 'Ditemukan lebih dari satu kontrak UTAMA. Perbaiki data kontrak sebelum mengajukan tagihan.',
    };
  }

  const contract = mainContracts[0];
  const options = buildBillingPeriodOptions({
    realizations: contract.progressRealizations.map((r) => ({
      periodYear: r.periodYear,
      periodMonth: r.periodMonth,
      cumulativeProgress: r.cumulativeProgress.toString(),
    })),
    billings: contract.billings.map((b) => ({
      periodYear: b.periodYear,
      periodMonth: b.periodMonth,
      billedProgressPct: b.billedProgressPct?.toString() ?? null,
    })),
    closedPeriodKeys,
    rangeStart: { periodYear: project.cashFlowStartYear, periodMonth: project.cashFlowStartMonth },
    rangeEnd: { periodYear: project.cashFlowEndYear, periodMonth: project.cashFlowEndMonth },
  });

  return {
    projectCode: project.code,
    mainContract: {
      id: contract.id,
      name: contract.name,
      contractValue: decimalToMoneyString(contract.contractValue),
      dpPercentage: decimalToPercentString(contract.dpPercentage),
      retentionPercentage: decimalToPercentString(contract.retentionPercentage),
    },
    options,
  };
}

export async function createContractBilling(
  userId: string,
  projectId: string,
  input: CreateContractBillingInput,
): Promise<ContractBillingDTO> {
  const access = await authorizeProjectAccess(
    userId,
    projectId,
    ['ADMIN', 'KEUANGAN'],
    { mode: 'write' },
  );
  const parsed = createContractBillingSchema.parse(input);

  const mainContracts = await db.contract.findMany({
    where: { projectId, type: 'UTAMA' },
    orderBy: { createdAt: 'asc' },
  });

  if (mainContracts.length === 0) {
    throw new NotFoundError('Kontrak UTAMA tidak ditemukan pada proyek ini.');
  }
  if (mainContracts.length > 1) {
    throw new ConflictError('Ditemukan lebih dari satu kontrak UTAMA. Perbaiki data kontrak sebelum mengajukan tagihan.');
  }
  const contract = mainContracts[0];

  const submittedDate = toDatabaseDate(parsed.submittedDate);
  if (submittedDate === null) {
    throw new RangeError('Tanggal pengajuan tagihan tidak valid.');
  }

  const dueDate =
    parsed.dueDate === null || parsed.dueDate === undefined
      ? addDays(submittedDate, contract.billingTopDays)
      : toDatabaseDate(parsed.dueDate);
  if (dueDate === null) {
    throw new RangeError('Tanggal jatuh tempo tagihan tidak valid.');
  }
  if (differenceInCalendarDays(dueDate, submittedDate) < 0) {
    throw new ValidationError('Jatuh tempo tidak boleh sebelum tanggal ajuan.', {
      fieldErrors: { dueDate: ['Jatuh tempo tidak boleh sebelum tanggal ajuan.'] },
    });
  }

  const period = { periodYear: parsed.periodYear, periodMonth: parsed.periodMonth };
  const periodIndex = period.periodYear * 12 + period.periodMonth;
  const startIndex = access.project.cashFlowStartYear * 12 + access.project.cashFlowStartMonth;
  const endIndex = access.project.cashFlowEndYear * 12 + access.project.cashFlowEndMonth;
  if (periodIndex < startIndex || periodIndex > endIndex) {
    throw new ValidationError('Periode tagihan berada di luar rentang cash flow proyek.', {
      fieldErrors: { periodYear: ['Periode tagihan berada di luar rentang cash flow proyek.'] },
    });
  }

  const duplicateInvoice = await db.contractBilling.findFirst({
    where: { contractId: contract.id, invoiceNumber: parsed.invoiceNumber },
    select: { id: true },
  });
  if (duplicateInvoice) {
    throw new ConflictError(`Nomor invoice "${parsed.invoiceNumber}" sudah digunakan untuk kontrak ini.`, {
      field: 'invoiceNumber',
    });
  }

  const closedPeriodKeys = await getClosedPeriodKeys(projectId);
  if (isPeriodClosed(period.periodYear, period.periodMonth, closedPeriodKeys)) {
    throw new ConflictError(LOCKED_PERIOD_MESSAGE, {
      ...period,
      isClosedPeriod: true,
    });
  }

  const [realizationRows, billingRows] = await Promise.all([
    db.monthlyProgressRealization.findMany({
      where: { contractId: contract.id },
      select: { periodYear: true, periodMonth: true, cumulativeProgress: true },
      orderBy: [{ periodYear: 'asc' }, { periodMonth: 'asc' }],
    }),
    db.contractBilling.findMany({
      where: { contractId: contract.id },
      select: { periodYear: true, periodMonth: true, billedProgressPct: true },
    }),
  ]);

  const options = buildBillingPeriodOptions({
    realizations: realizationRows.map((r) => ({
      periodYear: r.periodYear,
      periodMonth: r.periodMonth,
      cumulativeProgress: r.cumulativeProgress.toString(),
    })),
    billings: billingRows.map((b) => ({
      periodYear: b.periodYear,
      periodMonth: b.periodMonth,
      billedProgressPct: b.billedProgressPct?.toString() ?? null,
    })),
    closedPeriodKeys,
    rangeStart: { periodYear: access.project.cashFlowStartYear, periodMonth: access.project.cashFlowStartMonth },
    rangeEnd: { periodYear: access.project.cashFlowEndYear, periodMonth: access.project.cashFlowEndMonth },
  });

  const option = options.find((o) => o.periodYear === period.periodYear && o.periodMonth === period.periodMonth);
  if (!option) {
    throw new ValidationError('Periode tagihan harus dipilih dari bulan yang memiliki progres realisasi.', {
      fieldErrors: { periodMonth: ['Periode ini belum memiliki data progres realisasi.'] },
    });
  }
  if (!option.available) {
    const reason =
      option.unavailableReason === 'ALREADY_BILLED'
        ? 'Progres realisasi periode ini sudah ditagih sepenuhnya.'
        : option.unavailableReason === 'CLOSED'
          ? LOCKED_PERIOD_MESSAGE
          : option.unavailableReason === 'OUT_OF_RANGE'
            ? 'Periode tagihan berada di luar rentang cash flow proyek.'
            : 'Tidak ada delta progres realisasi yang bisa ditagih pada periode ini.';
    throw new ValidationError(reason, {
      fieldErrors: { periodMonth: [reason] },
    });
  }

  const billedProgressPct = new Decimal(option.remainingProgressPct);
  const amountNetto = calculateBillingNettoAmount(
    contract.contractValue.toString(),
    contract.dpPercentage.toString(),
    contract.retentionPercentage.toString(),
    billedProgressPct.toFixed(4),
  );
  if (amountNetto.lte(0)) {
    throw new ValidationError(
      'Nominal netto tagihan tidak dapat dihitung dari progres periode ini. Periksa nilai kontrak, DP, retensi, dan progres realisasi.',
      { fieldErrors: { periodMonth: ['Nominal netto tagihan harus lebih dari 0.'] } },
    );
  }

  assertFieldPermissions(
    access.effectiveRole,
    'ContractBilling',
    {
      periodYear: period.periodYear,
      periodMonth: period.periodMonth,
      invoiceNumber: parsed.invoiceNumber,
      submittedDate: parsed.submittedDate,
      dueDate: formatDatabaseDate(dueDate),
      amountNetto: amountNetto.toFixed(2),
      billedProgressPct: billedProgressPct.toFixed(4),
      status: 'DIAJUKAN',
      notes: parsed.notes ?? null,
    },
    'CREATE',
  );

  const created = await withTransaction(async (tx) => {
    const billing = await tx.contractBilling.create({
      data: {
        contractId: contract.id,
        periodYear: period.periodYear,
        periodMonth: period.periodMonth,
        invoiceNumber: parsed.invoiceNumber,
        submittedDate,
        dueDate,
        amountNetto: amountNetto.toFixed(2),
        billedProgressPct: billedProgressPct.toFixed(4),
        status: 'DIAJUKAN',
        notes: parsed.notes ?? null,
      },
      include: { contract: { select: { name: true } } },
    });

    await logActivity(
      {
        userId,
        action: 'CREATE',
        entityName: 'ContractBilling',
        entityId: billing.id,
        newValue: {
          projectId,
          contractId: billing.contractId,
          invoiceNumber: billing.invoiceNumber,
          periodYear: billing.periodYear,
          periodMonth: billing.periodMonth,
          submittedDate: formatDatabaseDate(billing.submittedDate),
          dueDate: formatDatabaseDate(billing.dueDate),
          amountNetto: billing.amountNetto.toString(),
          billedProgressPct: billing.billedProgressPct?.toString() ?? null,
          status: billing.status,
        },
      },
      tx,
    );

    return billing;
  });

  return toBillingDto(created);
}

export async function markContractBillingPaid(
  userId: string,
  projectId: string,
  input: MarkContractBillingPaidInput,
): Promise<ContractBillingDTO> {
  const access = await authorizeProjectAccess(
    userId,
    projectId,
    ['ADMIN', 'KEUANGAN'],
    { mode: 'write' },
  );
  const parsed = markContractBillingPaidSchema.parse(input);

  const billing = await db.contractBilling.findFirst({
    where: { id: parsed.billingId, contract: { projectId } },
    include: { contract: { select: { name: true } } },
  });

  if (!billing) {
    throw new NotFoundError('Tagihan tidak ditemukan pada proyek ini.');
  }

  if (billing.status === 'LUNAS' && billing.paidDate !== null) {
    return toBillingDto(billing);
  }

  const paidDate =
    parsed.paidDate === null || parsed.paidDate === undefined
      ? toDatabaseDate(todayDateString())
      : toDatabaseDate(parsed.paidDate);

  if (paidDate === null) {
    throw new RangeError('Tanggal pembayaran tagihan tidak valid.');
  }

  if (differenceInCalendarDays(paidDate, billing.submittedDate) < 0) {
    throw new ValidationError(
      'Tanggal cair tidak boleh sebelum tanggal ajuan tagihan.',
      {
        paidDate: formatDatabaseDate(paidDate),
        submittedDate: formatDatabaseDate(billing.submittedDate),
      },
    );
  }

  const paidPeriod = periodFromIsoDate(
    formatDatabaseDate(paidDate) ?? todayDateString(),
  );
  const closedPeriodKeys = await getClosedPeriodKeys(projectId);

  if (isPeriodClosed(paidPeriod.periodYear, paidPeriod.periodMonth, closedPeriodKeys)) {
    throw new ConflictError(LOCKED_PERIOD_MESSAGE, {
      ...paidPeriod,
      isClosedPeriod: true,
    });
  }

  assertFieldPermissions(
    access.effectiveRole,
    'ContractBilling',
    {
      status: 'LUNAS',
      paidDate: formatDatabaseDate(paidDate),
    },
    'UPDATE',
  );

  const updated = await withTransaction(async (tx) => {
    const result = await tx.contractBilling.update({
      where: { id: billing.id },
      data: { status: 'LUNAS', paidDate },
      include: { contract: { select: { name: true } } },
    });

    await logActivity(
      {
        userId,
        action: 'UPDATE',
        entityName: 'ContractBilling',
        entityId: result.id,
        oldValue: {
          status: billing.status,
          paidDate: formatDatabaseDate(billing.paidDate),
        },
        newValue: {
          status: result.status,
          paidDate: formatDatabaseDate(result.paidDate),
        },
      },
      tx,
    );

    return result;
  });

  return toBillingDto(updated);
}

export async function deleteContractBilling(
  userId: string,
  projectId: string,
  input: DeleteContractBillingInput,
): Promise<void> {
  const access = await authorizeProjectAccess(userId, projectId, ['ADMIN'], {
    mode: 'write',
  });
  const parsed = deleteContractBillingSchema.parse(input);

  const billing = await db.contractBilling.findFirst({
    where: { id: parsed.billingId, contract: { projectId } },
  });

  if (!billing) {
    throw new NotFoundError('Tagihan tidak ditemukan pada proyek ini.');
  }

  const closedPeriodKeys = await getClosedPeriodKeys(projectId);

  if (isPeriodClosed(billing.periodYear, billing.periodMonth, closedPeriodKeys)) {
    throw new ConflictError(LOCKED_PERIOD_MESSAGE, {
      periodYear: billing.periodYear,
      periodMonth: billing.periodMonth,
      isClosedPeriod: true,
    });
  }

  assertFieldPermissions(access.effectiveRole, 'ContractBilling', {}, 'DELETE');

  await withTransaction(async (tx) => {
    await tx.contractBilling.delete({ where: { id: billing.id } });

    await logActivity(
      {
        userId,
        action: 'DELETE',
        entityName: 'ContractBilling',
        entityId: billing.id,
        oldValue: {
          contractId: billing.contractId,
          invoiceNumber: billing.invoiceNumber,
          periodYear: billing.periodYear,
          periodMonth: billing.periodMonth,
          amountNetto: billing.amountNetto.toString(),
          status: billing.status,
        },
      },
      tx,
    );
  });
}
