import { create } from "zustand";

import { auth, type Tokens } from "@/services/auth";
import type { OutletRef } from "@/types";
import { suspendedMessage, useMerchantStatus } from "./merchant-status-store";
import { useCart } from "./cart-store";
import { showBanner } from "./in-app-banner-store";
import { useOutletStore } from "./outlet-store";
import { ApiError } from "@/services/http";

export type Role = "OWNER" | "CASHIER";
export type User = {
  id?: string;
  fullName: string;
  email: string;
  role?: Role;
  outlet?: OutletRef | null;
  username?: string | null;
  mustChangePassword?: boolean;
  merchantAccess?: boolean;
};
type SessionState = {
  user: User | null;
  tokens: Tokens | null;
  login: (user: User, tokens?: Tokens) => void;
  update: (patch: Partial<User>) => void;
  logout: () => void;
};

export const useSession = create<SessionState>((set) => ({
  user: null,
  tokens: null,
  login: (user, tokens) => set({ user: { role: "OWNER", ...user }, tokens: tokens ?? null }),
  update: (patch) => set((state) => (state.user ? { user: { ...state.user, ...patch } } : {})),
  logout: () => {
    useMerchantStatus.setState({ status: undefined, businessName: undefined });
    useOutletStore.getState().reset();
    useCart.getState().clear();
    set({ user: null, tokens: null });
  },
}));

export const isCashier = (user: User | null) => user?.role === "CASHIER";

let refreshInFlight: { previous: Tokens; pending: Promise<Tokens> } | undefined;

export async function withSession<T>(request: (token: string) => Promise<T>): Promise<T> {
  const { tokens, user } = useSession.getState();
  if (!tokens) throw new Error("Silakan masuk kembali.");

  const run = async (token: string) => {
    try {
      return await request(token);
    } catch (error) {
      if (user?.role === "OWNER" && error instanceof ApiError && error.code === "MERCHANT_SUSPENDED" &&
          useSession.getState().user === user) {
        useMerchantStatus.setState({ status: "SUSPENDED" });
      }
      if (user?.role === "CASHIER" && error instanceof ApiError && error.status === 403 &&
          error.code === "OUTLET_INACTIVE" && useSession.getState().user === user) {
        useSession.getState().logout();
        showBanner({ title: "Outlet tidak aktif", message: "Silakan masuk kembali atau hubungi pemilik usaha.", tone: "warning" });
      }
      throw error;
    }
  };
  try {
    return await run(tokens.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }

  const current = useSession.getState();
  if (current.user !== user || !current.tokens) throw new Error("Sesi telah berakhir.");
  if (current.tokens !== tokens) return run(current.tokens.accessToken);

  if (refreshInFlight?.previous !== tokens) {
    const pending = auth.refresh(tokens.refreshToken).finally(() => {
      if (refreshInFlight?.pending === pending) refreshInFlight = undefined;
    });
    refreshInFlight = { previous: tokens, pending };
  }
  const pending = refreshInFlight.pending;
  let updated: Tokens;
  try {
    updated = await pending;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.code === "REFRESH_TOKEN_INVALID") &&
      useSession.getState().tokens === tokens) {
      useSession.getState().logout();
      throw new Error(user?.role === "CASHIER"
        ? "Sesi berakhir. Akun mungkin telah masuk di perangkat lain. Silakan masuk kembali."
        : "Sesi berakhir. Silakan masuk kembali.");
    }
    throw error;
  }
  if (useSession.getState().user !== user) throw new Error("Sesi telah berakhir.");
  useSession.setState({ tokens: updated });
  return run(updated.accessToken);
}

export function withMerchantWrite<T>(request: (token: string) => Promise<T>) {
  if (useSession.getState().user?.role === "OWNER" && useMerchantStatus.getState().status === "SUSPENDED") {
    return Promise.reject(new ApiError(403, suspendedMessage, "MERCHANT_SUSPENDED"));
  }
  return withSession(request);
}
