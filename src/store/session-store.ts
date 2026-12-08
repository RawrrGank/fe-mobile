import { create } from "zustand";

/**
 * Who is "logged in" (dummy). No token, nothing saved on the device.
 * TODO(integrasi): login sungguhan + simpan sesi (mis. expo-secure-store).
 */
type SessionState = {
  user: { fullName: string; email: string } | null;
  login: (user: { fullName: string; email: string }) => void;
  logout: () => void;
};

export const useSession = create<SessionState>((set) => ({
  user: null,
  login: (user) => set({ user }),
  logout: () => set({ user: null }),
}));
