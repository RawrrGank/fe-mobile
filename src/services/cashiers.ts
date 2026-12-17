import type { OutletRef, OutletStatus } from "@/types";
import { outletQuery } from "./outlets";
import { mockCashiers } from "@/mocks/pos";
import { withMerchantWrite, withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

export type Cashier = {
  id: string;
  outlet: (OutletRef & { status: OutletStatus }) | null;
  name: string;
  username: string;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
};
export type LoginRecord = { at?: string; device?: string; ip?: string };

export type CashierService = {
  list: (outletId?: string | null) => Promise<Cashier[]>;
  detail: (id: string) => Promise<Cashier>;
  create: (name: string, outletId: string) => Promise<{ cashier: Cashier; initialPassword: string }>;
  rename: (id: string, name: string) => Promise<Cashier>;
  move: (id: string, outletId: string) => Promise<Cashier>;
  resetPassword: (id: string) => Promise<{ initialPassword?: string }>;
  setStatus: (id: string, active: boolean) => Promise<Cashier>;
  loginHistory: (id: string, page: number) => Promise<Page<LoginRecord>>;
};

const path = (id: string) => `/pos/cashiers/${encodeURIComponent(id)}`;

const real: CashierService = {
  list: (outletId) => withSession((token) => data(`/pos/cashiers${outletQuery(outletId)}`, { token })),
  detail: (id) => withSession((token) => data(path(id), { token })),
  // TODO(BE): AUTH-05 menyebut bagian nama username 3–15 huruf kecil/angka, kontrak hanya menerima `name`.
  create: (name, outletId) => withMerchantWrite((token) => data("/pos/cashiers", { method: "POST", body: { name, outletId }, token })),
  rename: (id, name) => withMerchantWrite((token) => data(path(id), { method: "PATCH", body: { name }, token })),
  move: (id, outletId) => withMerchantWrite((token) => data(path(id), { method: "PATCH", body: { outletId }, token })),
  resetPassword: (id) => withMerchantWrite((token) => data(`${path(id)}/reset-password`, { method: "POST", token })),
  setStatus: (id, active) => withMerchantWrite((token) => data(`${path(id)}/status`, { method: "PATCH", body: { active }, token })),
  loginHistory: (id, page) => withSession((token) => http(`${path(id)}/login-history?page=${page}&size=20`, { token })),
};

export const cashiers = useMock ? mockCashiers : real;
