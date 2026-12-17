import { create } from "zustand";

import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";

export type Role = "OWNER" | "CASHIER";
export type User = {
  id?: string;
  fullName: string;
  email: string;
  role?: Role;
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
  logout: () => set({ user: null, tokens: null }),
}));

export const isCashier = (user: User | null) => user?.role === "CASHIER";

let refreshInFlight: { previous: Tokens; pending: Promise<Tokens> } | undefined;

export async function withSession<T>(request: (token: string) => Promise<T>): Promise<T> {
  const { tokens, user } = useSession.getState();
  if (!tokens) throw new Error("Silakan masuk kembali.");

  try {
    return await request(tokens.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }

  const current = useSession.getState();
  if (current.user !== user || !current.tokens) throw new Error("Sesi telah berakhir.");
  if (current.tokens !== tokens) return request(current.tokens.accessToken);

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
  return request(updated.accessToken);
}
