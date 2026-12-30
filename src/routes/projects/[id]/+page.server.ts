import { requireUser } from '$lib/server/auth/guard';
import { getProjectCashFlow, listContractBillings, listPeriodSnapshots, listProcurementMatrix } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  const user = requireUser(locals);
  const id = params.id;
  const [cashFlow, procurement, billings, snapshots] = await Promise.all([
    getProjectCashFlow(user.id, id).catch(() => null),
    listProcurementMatrix(user.id, id).catch(() => null),
    listContractBillings(user.id, id).catch(() => null),
    listPeriodSnapshots(user.id, id).catch(() => []),
  ]);
  return {
    cashFlow: JSON.parse(JSON.stringify(cashFlow)) as unknown,
    procurement: JSON.parse(JSON.stringify(procurement)) as unknown,
    billings: JSON.parse(JSON.stringify(billings)) as unknown,
    snapshots: JSON.parse(JSON.stringify(snapshots)) as unknown,
  };
};
