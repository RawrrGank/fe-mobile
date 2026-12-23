import { firebaseConfigured, getDb } from "@/lib/firebase";
import { mockNoteTemplates } from "@/mocks/note-templates";
import { useMock } from "./http";

/**
 * Preset catatan kasir, disimpan per outlet di Firestore (bukan di backend).
 * ORDER = catatan per bill ("Dine in", "Takeaway") → `orderNote`; ITEM = catatan per produk ("Tanpa gula") → `items[].note`.
 */
export type NoteKind = "ORDER" | "ITEM";
export type NoteTemplate = { id: string; text: string };

export type NoteTemplateService = {
  list: (outletId: string, kind: NoteKind) => Promise<NoteTemplate[]>;
  create: (outletId: string, kind: NoteKind, text: string) => Promise<NoteTemplate>;
  update: (id: string, text: string, outletId?: string) => Promise<NoteTemplate>;
  remove: (id: string, outletId?: string) => Promise<void>;
};

/** Batas catatan di checkout (bill dan produk). Template dibatasi separuhnya agar bisa digabung. */
export const NOTE_MAX_LENGTH = 40;
export const NOTE_TEMPLATE_MAX_LENGTH = 20;
export const NOTE_TEMPLATE_LIMIT = 20;
export const noteTemplatesAvailable = useMock || firebaseConfigured;

export const noteKindLabel: Record<NoteKind, string> = { ORDER: "Per bill", ITEM: "Per produk" };

const COLLECTION = "noteTemplates";
/** Batas baca per query; sedikit di atas batas template agar data lebih tetap terlihat (materi Sesi 6). */
const QUERY_LIMIT = 25;

/** Returns the trimmed text, or throws an Indonesian message for the form. */
export function cleanNoteTemplate(text: string) {
  const value = text.trim().replace(/\s+/g, " ");
  if (!value) throw new Error("Tulis catatan template terlebih dahulu.");
  if (value.length > NOTE_TEMPLATE_MAX_LENGTH) throw new Error(`Maksimal ${NOTE_TEMPLATE_MAX_LENGTH} karakter.`);
  if (value.includes(",")) throw new Error("Jangan pakai koma di dalam template.");
  return value;
}

const firestore = (outletId?: string) => {
  if (!outletId) throw new Error("Pilih outlet untuk mengelola template.");
  return Promise.all([getDb(outletId), import("firebase/firestore")]);
};
const templatesQuery = (db: import("firebase/firestore").Firestore, fs: typeof import("firebase/firestore"), outletId: string, kind: NoteKind) =>
  fs.query(fs.collection(db, COLLECTION), fs.where("outletId", "==", outletId), fs.where("kind", "==", kind), fs.limit(QUERY_LIMIT));

/** Dokumen lama menyimpan milidetik (`Date.now()`), dokumen baru menyimpan Timestamp server. */
const millis = (value: unknown) =>
  typeof value === "number" ? value : (value as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;

function mapTemplates(snapshot: import("firebase/firestore").QuerySnapshot) {
  return snapshot.docs
    // `estimate`: tulisan yang belum dikonfirmasi server tetap punya waktu, jadi urutannya tidak melompat.
    .map((entry) => {
      const data = entry.data({ serverTimestamps: "estimate" });
      return { id: entry.id, text: String(data.text ?? ""), createdAt: millis(data.createdAt) };
    })
    .sort((a, b) => a.createdAt - b.createdAt)
    .map(({ id, text }) => ({ id, text }));
}

export function watchNoteTemplates(outletId: string, kind: NoteKind, onItems: (items: NoteTemplate[]) => void, onError: (error: unknown) => void) {
  let disposed = false;
  let unsubscribe: (() => void) | undefined;
  let renew: ReturnType<typeof setTimeout> | undefined;
  const subscribe = async () => {
    try {
      if (useMock) {
        const items = await mockNoteTemplates.list(outletId, kind);
        if (!disposed) onItems(items);
        return;
      }
      const [db, fs] = await firestore(outletId);
      if (disposed) return;
      unsubscribe?.();
      unsubscribe = fs.onSnapshot(templatesQuery(db, fs, outletId, kind), (snapshot) => {
        if (!disposed) onItems(mapTemplates(snapshot));
      }, (error) => { if (!disposed) onError(error); });
      renew = setTimeout(() => void subscribe(), 4 * 60_000);
    } catch (error) {
      if (!disposed) onError(error);
    }
  };
  void subscribe();
  return () => {
    disposed = true;
    clearTimeout(renew);
    unsubscribe?.();
  };
}

const real: NoteTemplateService = {
  list: async (outletId, kind) => {
    const [db, fs] = await firestore(outletId);
    return mapTemplates(await fs.getDocs(templatesQuery(db, fs, outletId, kind)));
  },
  create: async (outletId, kind, text) => {
    const [db, fs] = await firestore(outletId);
    const now = fs.serverTimestamp();
    const ref = await fs.addDoc(fs.collection(db, COLLECTION), { outletId, kind, text, createdAt: now, updatedAt: now });
    return { id: ref.id, text };
  },
  update: async (id, text, outletId) => {
    const [db, fs] = await firestore(outletId);
    await fs.updateDoc(fs.doc(db, COLLECTION, id), { text, updatedAt: fs.serverTimestamp() });
    return { id, text };
  },
  remove: async (id, outletId) => {
    const [db, fs] = await firestore(outletId);
    await fs.deleteDoc(fs.doc(db, COLLECTION, id));
  },
};

const adapter = useMock ? mockNoteTemplates : real;

/** Menegakkan validasi teks dan batas template di service, bukan hanya di UI. */
export const noteTemplates: NoteTemplateService = {
  ...adapter,
  create: async (outletId, kind, text) => {
    const value = cleanNoteTemplate(text);
    if ((await adapter.list(outletId, kind)).length >= NOTE_TEMPLATE_LIMIT) {
      throw new Error(`Maksimal ${NOTE_TEMPLATE_LIMIT} template per jenis.`);
    }
    return adapter.create(outletId, kind, value);
  },
  update: async (id, text, outletId) => adapter.update(id, cleanNoteTemplate(text), outletId),
};
