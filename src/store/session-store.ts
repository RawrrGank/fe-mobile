import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import { queryClient } from "@/lib/query-client";
import { clearSecureData } from "@/lib/secure-storage";
import { readRefreshToken, writeRefreshToken } from "@/lib/session-storage";
import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";
import type { OutletRef } from "@/types";
import { suspendedMessage, useMerchantStatus } from "./merchant-status-store";
import { useCart } from "./cart-store";
import { showBanner } from "./in-app-banner-store";
import { clearOnboardingDraft, useOnboarding } from "./onboarding-store";
import { useOutletStore } from "./outlet-store";
import { resetPaymentVoice } from "./payment-voice-store";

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
  login: (user: User, tokens?: Tokens) => Promise<void>;
  update: (patch: Partial<User>) => void;
  logout: () => Promise<void>;
};

export const useSession = create<SessionState>()(immer((set) => ({
  user: null,
  tokens: null,
  login: async (user, tokens) => {
    await writeRefreshToken(tokens?.refreshToken ?? null);
    set({ user: { role: "OWNER", ...user }, tokens: tokens ?? null });
  },
  update: (patch) =>
    set((state) => {
      if (state.user) Object.assign(state.user, patch);
    }),
  logout: () => {
    useMerchantStatus.setState({ status: undefined, businessName: undefined });
    useOutletStore.getState().reset();
    useCart.getState().clear();
    resetPaymentVoice();
    clearOnboardingDraft();
    // Buang cache server agar data akun sebelumnya tidak tampil untuk pengguna berikutnya.
    queryClient.clear();
    set({ user: null, tokens: null });
    // Hapus semua data SecureStore (token + draf pendaftaran), bukan hanya refresh token.
    return Promise.all([writeRefreshToken(null), clearSecureData()]).then(() => undefined);
  },
})));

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
  if (useSession.getState().user) return;
  const refreshToken = await readRefreshToken();
  if (!refreshToken) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const tokens = await auth.refresh(refreshToken, controller.signal);
    // Save the rotated token before fetching the profile, which can fail independently.
    await writeRefreshToken(tokens.refreshToken);
    const profile = await auth.me(tokens.accessToken, controller.signal);
    if (profile.isActive === false || (profile.role !== "OWNER" && profile.role !== "CASHIER")) {
      await writeRefreshToken(null);
      return;
    }

    const email = profile.email ?? "";
    if (profile.role === "OWNER") {
      useOnboarding.getState().set({ email, phone: profile.phone?.replace(/^(?:\+62|62|0)/, "") ?? "" });
    }
    useSession.setState({
      tokens,
      user: {
        id: profile.id,
        role: profile.role,
        fullName: profile.name,
        email,
        outlet: profile.outlet,
        username: profile.username,
        mustChangePassword: profile.mustChangePassword,
        merchantAccess: profile.role === "OWNER" ? !!profile.merchantId : undefined,
      },
    });
  } catch (error) {
    if (!sessionRejected(error)) throw error;
    await writeRefreshToken(null);
  } finally {
    clearTimeout(timeout);
  }
}

let refreshInFlight: { previous: Tokens; pending: Promise<void> } | undefined;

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
        await useSession.getState().logout();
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
    const pending = auth.refresh(tokens.refreshToken)
      .then(async (updated) => {
        if (useSession.getState().tokens !== tokens) throw new Error("Sesi telah berakhir.");
        // Enqueue the write before publishing the new tokens or allowing logout.
        const saved = writeRefreshToken(updated.refreshToken);
        useSession.setState({ tokens: updated });
        await saved.catch(() => {
          if (useSession.getState().tokens === updated) {
            showBanner({ title: "Sesi tidak tersimpan", message: "Kamu mungkin perlu masuk kembali saat aplikasi dibuka ulang.", tone: "warning" });
          }
        });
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
    if (sessionRejected(error) && useSession.getState().tokens === tokens) {
      await useSession.getState().logout();
      throw new Error(user?.role === "CASHIER"
        ? "Sesi berakhir. Akun mungkin telah masuk di perangkat lain. Silakan masuk kembali."
        : "Sesi berakhir. Silakan masuk kembali.");
    }
    throw error;
  }
  const latest = useSession.getState();
  if (latest.user !== user || !latest.tokens) throw new Error("Sesi telah berakhir.");
  return run(latest.tokens.accessToken);
}

export function withMerchantWrite<T>(request: (token: string) => Promise<T>) {
  if (useSession.getState().user?.role === "OWNER" && useMerchantStatus.getState().status === "SUSPENDED") {
    return Promise.reject(new ApiError(403, suspendedMessage, "MERCHANT_SUSPENDED"));
  }
  return withSession(request);
}
