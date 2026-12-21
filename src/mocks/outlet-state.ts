import { ApiError } from "@/services/http";
import type { OutletDetail } from "@/services/outlets";
import type { OutletRef } from "@/types";

import { OUTLETS, SETTLEMENT_ACCOUNTS } from "./fixtures";

export const outletRef = ({ id, code, name }: OutletRef): OutletRef => ({ id, code, name });
export const mockOutletDetails = new Map<string, OutletDetail>(OUTLETS.map((outlet) => [outlet.id, {
  ...outlet,
  location: { lat: -6.26, lng: 106.81 },
  cityQrisLabel: "JAKARTA SELATAN",
  cashiers: [],
  qrString: `WONDR-MERCHANT-DEMO-STATIC:${outlet.nmid}`,
  version: 1,
  updatedAt: outlet.createdAt,
}]));
export const mockAccountChanges = new Map<string, { at: number; before: OutletDetail["settlementAccount"] }[]>([
  // Kemang had an inactive destination for one day before the demo; those payments are retried.
  ["o2", [
    { at: Date.now() - 2 * 86_400_000, before: SETTLEMENT_ACCOUNTS[1] },
    { at: Date.now() - 86_400_000, before: { ...SETTLEMENT_ACCOUNTS[1], status: "INACTIVE" } },
  ]],
]);
export const outletFailure = (status: number, code: string, message: string): never => {
  throw new ApiError(status, message, code);
};
export const getMockOutlet = (id?: string | null): OutletDetail => {
  const outlet = mockOutletDetails.get(id || "o1");
  return outlet ?? outletFailure(404, "OUTLET_NOT_FOUND", "Outlet tidak ditemukan.");
};
export const mockOutletList = () => [...mockOutletDetails.values()];
export const mockSettlementAccountAt = (id: string, time: number) => {
  const change = mockAccountChanges.get(id)?.find(({ at }) => at > time);
  return change ? change.before : getMockOutlet(id).settlementAccount;
};
export function requireActiveMockOutlet(id?: string | null) {
  const outlet = getMockOutlet(id);
  if (outlet.status !== "ACTIVE") outletFailure(409, "OUTLET_INACTIVE", "Outlet tidak aktif. Pilih outlet lain.");
  return outlet;
}
