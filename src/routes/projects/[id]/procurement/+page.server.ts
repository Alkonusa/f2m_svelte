import { requireUser } from '$lib/server/auth/guard';
import { getProjectCashFlow, listContractBillings, listPeriodSnapshots, listProcurementMatrix, listProjectActivity } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  const user = requireUser(locals);
  const id = params.id;

  // Kegagalan memuat pengadaan TIDAK boleh disamarkan sebagai "belum ada data":
  // error diteruskan secara eksplisit agar halaman menampilkan pesan + tombol coba lagi.
  let procurement: unknown = null;
  let procurementError: string | null = null;
  try {
    procurement = await listProcurementMatrix(user.id, id);
  } catch (error) {
    procurementError = error instanceof Error ? error.message : 'Gagal memuat data pengadaan.';
  }

  const [cashFlow, billings, snapshots, activity] = await Promise.all([
    getProjectCashFlow(user.id, id).catch(() => null),
    listContractBillings(user.id, id).catch(() => null),
    listPeriodSnapshots(user.id, id).catch(() => []),
    user.role === 'ADMIN' ? listProjectActivity(user.id, id).catch(() => null) : Promise.resolve(null),
  ]);
  return {
    cashFlow: JSON.parse(JSON.stringify(cashFlow)) as unknown,
    procurement: JSON.parse(JSON.stringify(procurement)) as unknown,
    procurementError,
    billings: JSON.parse(JSON.stringify(billings)) as unknown,
    snapshots: JSON.parse(JSON.stringify(snapshots)) as unknown,
    activity: JSON.parse(JSON.stringify(activity)) as unknown,
  };
};
