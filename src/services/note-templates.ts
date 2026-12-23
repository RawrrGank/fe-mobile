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
  update: (id: string, text: string) => Promise<NoteTemplate>;
  remove: (id: string) => Promise<void>;
};

/** Batas catatan di checkout (bill dan produk). Template dibatasi separuhnya agar bisa digabung. */
export const NOTE_MAX_LENGTH = 40;
export const NOTE_TEMPLATE_MAX_LENGTH = 20;
export const NOTE_TEMPLATE_LIMIT = 20;
export const noteTemplatesAvailable = useMock || firebaseConfigured;

export const noteKindLabel: Record<NoteKind, string> = { ORDER: "Per bill", ITEM: "Per produk" };

const COLLECTION = "noteTemplates";

/** Returns the trimmed text, or throws an Indonesian message for the form. */
export function cleanNoteTemplate(text: string) {
  const value = text.trim().replace(/\s+/g, " ");
  if (!value) throw new Error("Tulis catatan template terlebih dahulu.");
  if (value.length > NOTE_TEMPLATE_MAX_LENGTH) throw new Error(`Maksimal ${NOTE_TEMPLATE_MAX_LENGTH} karakter.`);
  if (value.includes(",")) throw new Error("Jangan pakai koma di dalam template.");
  return value;
}

const firestore = () => Promise.all([getDb(), import("firebase/firestore")]);

const real: NoteTemplateService = {
  list: async (outletId, kind) => {
    const [db, fs] = await firestore();
    const snapshot = await fs.getDocs(
      fs.query(fs.collection(db, COLLECTION), fs.where("outletId", "==", outletId), fs.where("kind", "==", kind)),
    );
    // Diurutkan di klien agar tidak butuh indeks komposit.
    return snapshot.docs
      .map((entry) => ({ id: entry.id, text: String(entry.data().text ?? ""), createdAt: Number(entry.data().createdAt ?? 0) }))
      .sort((a, b) => a.createdAt - b.createdAt)
      .map(({ id, text }) => ({ id, text }));
  },
  create: async (outletId, kind, text) => {
    const [db, fs] = await firestore();
    const now = Date.now();
    const ref = await fs.addDoc(fs.collection(db, COLLECTION), { outletId, kind, text, createdAt: now, updatedAt: now });
    return { id: ref.id, text };
  },
  update: async (id, text) => {
    const [db, fs] = await firestore();
    await fs.updateDoc(fs.doc(db, COLLECTION, id), { text, updatedAt: Date.now() });
    return { id, text };
  },
  remove: async (id) => {
    const [db, fs] = await firestore();
    await fs.deleteDoc(fs.doc(db, COLLECTION, id));
  },
};

const adapter = useMock ? mockNoteTemplates : real;

/** Menegakkan batas template per outlet dan jenis di service, bukan hanya di UI. */
export const noteTemplates: NoteTemplateService = {
  ...adapter,
  create: async (outletId, kind, text) => {
    if ((await adapter.list(outletId, kind)).length >= NOTE_TEMPLATE_LIMIT) {
      throw new Error(`Maksimal ${NOTE_TEMPLATE_LIMIT} template per jenis.`);
    }
    return adapter.create(outletId, kind, text);
  },
};
