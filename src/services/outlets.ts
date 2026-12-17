import { mockOutlets } from "@/mocks/outlets";
import { withMerchantWrite, withSession } from "@/store/session-store";
import type { Outlet, OutletRef, OutletStatus, SettlementAccount } from "@/types";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

export type OutletFields = {
  name: string;
  displayNameQris: string;
  address: string;
  cityCode: string;
  location: { lat: number; lng: number };
};

export type OutletDetail = Outlet & {
  location: OutletFields["location"] | null;
  cityQrisLabel: string;
  qrString: string;
  cashiers: { id: string; name: string; username: string; active: boolean }[];
  version: number;
  updatedAt: string;
};
export type EligibleAccount = Omit<SettlementAccount, "status"> & { usedByOutlets: OutletRef[] };
export type OutletChange =
  | { type: "CREATE"; data: OutletFields & { settlementAccountId: string } }
  | { type: "UPDATE"; outletId: string; data: Partial<OutletFields> }
  | { type: "CHANGE_ACCOUNT"; outletId: string; data: { settlementAccountId: string } }
  | { type: "DEACTIVATE" | "ACTIVATE"; outletId: string };
export type PendingOutletChange = {
  changeId: string;
  type: OutletChange["type"];
  outletId: string | null;
  expiresAt: string;
  emailMasked: string;
  summary: string;
};
export type OutletHistory = {
  id: string;
  changeType: OutletChange["type"];
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  actorName: string;
  otpVerifiedAt: string | null;
  createdAt: string;
};
export type OutletService = {
  list: (status?: OutletStatus) => Promise<Outlet[]>;
  detail: (id: string) => Promise<OutletDetail>;
  history: (id: string, page: number) => Promise<Page<OutletHistory>>;
  eligibleAccounts: () => Promise<EligibleAccount[]>;
  request: (change: OutletChange) => Promise<PendingOutletChange>;
  resend: (changeId: string) => Promise<PendingOutletChange>;
  confirm: (changeId: string, otp: string) => Promise<OutletDetail>;
  cancel: (changeId: string) => Promise<void>;
};

const outletPath = (id: string) => `/outlets/${encodeURIComponent(id)}`;
const changePath = (id: string) => `/outlets/changes/${encodeURIComponent(id)}`;
const real: OutletService = {
  list: (status) => withSession((token) => data(status ? `/outlets?status=${status}` : "/outlets", { token })),
  detail: (id) => withSession((token) => data(outletPath(id), { token })),
  history: (id, page) => withSession((token) => http(`${outletPath(id)}/history?page=${page}&size=20`, { token })),
  eligibleAccounts: () => withSession((token) => data("/outlets/eligible-accounts", { token })),
  request: (body) => withMerchantWrite((token) => data("/outlets/changes", { token, method: "POST", body })),
  resend: (id) => withMerchantWrite((token) => data(`${changePath(id)}/resend-otp`, { token, method: "POST" })),
  confirm: (id, otp) => withMerchantWrite((token) => data(`${changePath(id)}/confirm`, { token, method: "POST", body: { otp } })),
  cancel: (id) => withSession((token) => http(changePath(id), { token, method: "DELETE" })),
};

export const outlets: OutletService = useMock ? mockOutlets : real;

export function outletQuery(outletId?: string | null) {
  return outletId && outletId !== "all" ? `?outletId=${encodeURIComponent(outletId)}` : "";
}
