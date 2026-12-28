import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { clearSecureData } from "@/lib/secure-storage";
import { expoSecureAdapter } from "@/lib/session-storage";
import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";
import type { OutletRef } from "@/types";
import { useAppLock } from "./app-lock-store";
import { suspendedMessage, useMerchantStatus } from "./merchant-status-store";
import { showBanner } from "./in-app-banner-store";
import { resetAccountData } from "./logout-reset";
import { useOnboarding } from "./onboarding-store";

export type Role = "OWNER" | "CASHIER";
export type User = {
  id?: string;
  fullName: string;
  email: string;
  role?: Role;
  outlet?: OutletRef | null;
  username?: string | null;
  mustChangePassword?: boolean;
  /** Batas diskon CASHIER dalam persen; kosong berarti memakai batas bawaan. */
  maxDiscountPercent?: number | null;
  merchantAccess?: boolean;
};
type AuthState = {
  token: Tokens | null;
  user: User | null;
  /** `true` setelah sesi tersimpan selesai dibaca; `HydrationGate` menunggunya. */
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setSession: (token: Tokens | null, user: User | null) => void;
  clearSession: () => void;
  login: (user: User, token?: Tokens) => Promise<void>;
  update: (patch: Partial<User>) => void;
  logout: () => Promise<void>;
};

/** Sesi dari simpanan belum dipercaya sampai refresh token diterima server pada peluncuran ini. */
let verified = false;

export const useAuthStore = create<AuthState>()(
  persist(
    immer((set, get) => ({
      token: null,
      user: null,
      hasHydrated: false,
      setHasHydrated: (value) => set((s) => { s.hasHydrated = value; }),
      // `set` mengembalikan promise penulisan `persist`, jadi pemanggil bisa menunggunya.
      setSession: (token, user) => set((s) => { s.token = token; s.user = user; }),
      clearSession: () => {
        verified = false;
        return set((s) => { s.token = null; s.user = null; });
      },
      login: async (user, token) => {
        verified = true;
        // Password baru saja diperiksa, jadi PIN tidak diminta lagi.
        useAppLock.getState().signedIn();
        await get().setSession(token ?? null, { role: "OWNER", ...user });
      },
      update: (patch) =>
        set((s) => {
          if (s.user) Object.assign(s.user, patch);
        }),
      logout: async () => {
        resetAccountData();
        await get().clearSession();
        // Hapus semua data SecureStore (sesi + draf pendaftaran).
        await clearSecureData();
      },
    })),
    {
      name: "wondr-auth-secure",
      storage: createJSONStorage(() => expoSecureAdapter),
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (s) => s?.setHasHydrated(true),
    },
  ),
);

export const isCashier = (user: User | null) => user?.role === "CASHIER";

function sessionRejected(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === "REFRESH_TOKEN_INVALID" ||
    error.code === "ACCOUNT_INACTIVE" || error.code === "OUTLET_INACTIVE");
}

let restoreInFlight: Promise<void> | undefined;

export function restoreSession() {
  restoreInFlight ??= restoreSavedSession().finally(() => { restoreInFlight = undefined; });
  return restoreInFlight;
}

async function restoreSavedSession() {
  if (verified) return;
  const refreshToken = useAuthStore.getState().token?.refreshToken;
  if (!refreshToken) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const tokens = await auth.refresh(refreshToken, controller.signal);
    // Save the rotated token before fetching the profile, which can fail independently.
    await useAuthStore.getState().setSession(tokens, useAuthStore.getState().user);
    const profile = await auth.me(tokens.accessToken, controller.signal);
    if (profile.isActive === false || (profile.role !== "OWNER" && profile.role !== "CASHIER")) {
      // Akun lain bisa masuk di perangkat ini, jadi buang semua data akun, bukan hanya token.
      await useAuthStore.getState().logout();
      return;
    }

    const email = profile.email ?? "";
    if (profile.role === "OWNER") {
      useOnboarding.getState().set({ email, phone: profile.phone?.replace(/^(?:\+62|62|0)/, "") ?? "" });
    }
    verified = true;
    await useAuthStore.getState().setSession(tokens, {
        id: profile.id,
        role: profile.role,
        fullName: profile.name,
        email,
        outlet: profile.outlet,
        username: profile.username,
        mustChangePassword: profile.mustChangePassword,
        maxDiscountPercent: profile.maxDiscountPercent,
        merchantAccess: profile.role === "OWNER" ? !!profile.merchantId : undefined,
    });
  } catch (error) {
    if (!sessionRejected(error)) throw error;
    await useAuthStore.getState().logout();
  } finally {
    clearTimeout(timeout);
  }
}

let refreshInFlight: { previous: Tokens; pending: Promise<void> } | undefined;

export async function withSession<T>(request: (token: string) => Promise<T>): Promise<T> {
  const { token: tokens, user } = useAuthStore.getState();
  if (!tokens) throw new Error("Silakan masuk kembali.");

  const run = async (token: string) => {
    try {
      return await request(token);
    } catch (error) {
      if (user?.role === "OWNER" && error instanceof ApiError && error.code === "MERCHANT_SUSPENDED" &&
          useAuthStore.getState().user === user) {
        useMerchantStatus.setState({ status: "SUSPENDED" });
      }
      if (user?.role === "CASHIER" && error instanceof ApiError && error.status === 403 &&
          error.code === "OUTLET_INACTIVE" && useAuthStore.getState().user === user) {
        await useAuthStore.getState().logout();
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

  const current = useAuthStore.getState();
  if (current.user !== user || !current.token) throw new Error("Sesi telah berakhir.");
  if (current.token !== tokens) return run(current.token.accessToken);

  if (refreshInFlight?.previous !== tokens) {
    const pending = auth.refresh(tokens.refreshToken)
      .then(async (updated) => {
        if (useAuthStore.getState().token !== tokens) throw new Error("Sesi telah berakhir.");
        // `persist` memasukkan tulisan ke antrean saat itu juga, jadi logout sesudahnya tidak tertimpa.
        await useAuthStore.getState().setSession(updated, useAuthStore.getState().user);
      })
      .finally(() => {
        if (refreshInFlight?.pending === pending) refreshInFlight = undefined;
      });
    refreshInFlight = { previous: tokens, pending };
  }
  const pending = refreshInFlight.pending;
  try {
    await pending;
  } catch (error) {
    if (sessionRejected(error) && useAuthStore.getState().token === tokens) {
      await useAuthStore.getState().logout();
      throw new Error(user?.role === "CASHIER"
        ? "Sesi berakhir. Akun mungkin telah masuk di perangkat lain. Silakan masuk kembali."
        : "Sesi berakhir. Silakan masuk kembali.");
    }
    throw error;
  }
  const latest = useAuthStore.getState();
  if (latest.user !== user || !latest.token) throw new Error("Sesi telah berakhir.");
  return run(latest.token.accessToken);
}

export function withMerchantWrite<T>(request: (token: string) => Promise<T>) {
  if (useAuthStore.getState().user?.role === "OWNER" && useMerchantStatus.getState().status === "SUSPENDED") {
    return Promise.reject(new ApiError(403, suspendedMessage, "MERCHANT_SUSPENDED"));
  }
  return withSession(request);
}
