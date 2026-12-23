// Firestore hanya menyimpan data sekunder (template catatan pesanan). Uang, order, dan stok tetap di backend.
// Konfigurasi web Firebase bukan rahasia; keamanan data diatur oleh Firestore Rules.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = !!(config.apiKey && config.projectId && config.appId);

let ready: Promise<import("firebase/firestore").Firestore> | undefined;

/** Menyiapkan Firestore sekali dan masuk anonim agar Rules `request.auth != null` terpenuhi. */
export function getDb() {
  if (!firebaseConfigured) return Promise.reject(new Error("Firebase belum dikonfigurasi."));
  ready ??= (async () => {
    const [{ getApp, getApps, initializeApp }, { getAuth, signInAnonymously }, { getFirestore, initializeFirestore }] =
      await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]);
    const fresh = !getApps().length;
    const app = fresh ? initializeApp(config) : getApp();
    const auth = getAuth(app);
    if (!auth.currentUser) await signInAnonymously(auth);
    // Websocket kadang gagal di jaringan seluler; long polling jadi cadangan otomatis.
    return fresh ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }) : getFirestore(app);
  })().catch((error: unknown) => {
    ready = undefined; // izinkan coba lagi setelah gagal
    throw error;
  });
  return ready;
}
