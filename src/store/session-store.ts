import { create } from "zustand";

import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";

type User = { fullName: string; email: string };
type SessionState = {
  user: User | null;
  tokens: Tokens | null;
  login: (user: User, tokens?: Tokens) => void;
  logout: () => void;
};

export const useSession = create<SessionState>((set) => ({
  user: null,
  tokens: null,
  login: (user, tokens) => set({ user, tokens: tokens ?? null }),
  logout: () => set({ user: null, tokens: null }),
}));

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
  const updated = await refreshInFlight.pending;
  if (useSession.getState().user !== user) throw new Error("Sesi telah berakhir.");
  useSession.setState({ tokens: updated });
  return request(updated.accessToken);
}
