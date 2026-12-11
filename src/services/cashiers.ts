import { mockCashiers } from "@/mocks/pos";
import { withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

export type Cashier = {
  id: string;
  name: string;
  username: string;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
};
export type LoginRecord = { at?: string; device?: string; ip?: string };

export type CashierService = {
  list: () => Promise<Cashier[]>;
  detail: (id: string) => Promise<Cashier>;
  create: (name: string) => Promise<{ cashier: Cashier; initialPassword: string }>;
  rename: (id: string, name: string) => Promise<Cashier>;
  resetPassword: (id: string) => Promise<{ initialPassword?: string }>;
  setStatus: (id: string, active: boolean) => Promise<Cashier>;
  loginHistory: (id: string, page: number) => Promise<Page<LoginRecord>>;
};

const path = (id: string) => `/pos/cashiers/${encodeURIComponent(id)}`;

const real: CashierService = {
  list: () => withSession((token) => data("/pos/cashiers", { token })),
  detail: (id) => withSession((token) => data(path(id), { token })),
  // TODO(BE): AUTH-05 menyebut bagian nama username 3–15 huruf kecil/angka, kontrak hanya menerima `name`.
  create: (name) => withSession((token) => data("/pos/cashiers", { method: "POST", body: { name }, token })),
  rename: (id, name) => withSession((token) => data(path(id), { method: "PATCH", body: { name }, token })),
  resetPassword: (id) => withSession((token) => data(`${path(id)}/reset-password`, { method: "POST", token })),
  setStatus: (id, active) => withSession((token) => data(`${path(id)}/status`, { method: "PATCH", body: { active }, token })),
  loginHistory: (id, page) => withSession((token) => http(`${path(id)}/login-history?page=${page}&size=20`, { token })),
};

export const cashiers = useMock ? mockCashiers : real;
