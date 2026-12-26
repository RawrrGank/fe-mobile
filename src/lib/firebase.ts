import type { FirebaseApp } from "firebase/app";
import type { Firestore } from "firebase/firestore";

import { data } from "@/services/http";
import { useAuthStore, withSession } from "@/store/session-store";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = !!(config.apiKey && config.projectId && config.appId);

type Lease = {
  app?: FirebaseApp;
  db?: Firestore;
  expiresAt: number;
  pending?: Promise<Firestore>;
};
const leases = new Map<string, Lease>();
let nextApp = 0;

useAuthStore.subscribe((current, previous) => {
  if (current.user?.id === previous.user?.id) return;
  const apps = Array.from(leases.values(), ({ app }) => app).filter((app) => app !== undefined);
  leases.clear();
  if (apps.length) void import("firebase/app").then(({ deleteApp }) =>
    Promise.allSettled(apps.map((app) => deleteApp(app))));
});

/** Satu autentikasi Firebase in-memory per outlet, diberi akses sementara oleh API merchant. */
export function getDb(outletId: string): Promise<Firestore> {
  if (!firebaseConfigured) return Promise.reject(new Error("Firebase belum dikonfigurasi."));
  const userId = useAuthStore.getState().user?.id;
  if (!userId) return Promise.reject(new Error("Masuk untuk membuka template."));
  const lease = leases.get(outletId) ?? { expiresAt: 0 };
  leases.set(outletId, lease);
  if (lease.db && lease.expiresAt - Date.now() > 75_000) return Promise.resolve(lease.db);
  lease.pending ??= (async () => {
    const startedAt = Date.now();
    const [{ token, expiresAt }, appApi, authApi, fs] = await Promise.all([
      withSession((bearer) => data<{ token: string; expiresAt: number }>("/auth/firebase-token", {
        method: "POST", body: { outletId }, token: bearer,
      })),
      import("firebase/app"), import("firebase/auth"), import("firebase/firestore"),
    ]);
    if (leases.get(outletId) !== lease) throw new Error("Sesi template sudah berakhir.");
    if (!lease.app) {
      lease.app = appApi.initializeApp(config, `merchant-notes-${++nextApp}`);
      authApi.initializeAuth(lease.app, { persistence: authApi.inMemoryPersistence });
    }
    await authApi.signInWithCustomToken(authApi.getAuth(lease.app), token);
    if (leases.get(outletId) !== lease) throw new Error("Sesi template sudah berakhir.");
    lease.db ??= fs.initializeFirestore(lease.app, { experimentalAutoDetectLongPolling: true });
    lease.expiresAt = Math.min(expiresAt, startedAt + 5 * 60_000);
    return lease.db;
  })().finally(() => { lease.pending = undefined; });
  return lease.pending;
}
