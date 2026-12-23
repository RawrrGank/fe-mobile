import type { NoteKind, NoteTemplate, NoteTemplateService } from "@/services/note-templates";

const defaults: Record<NoteKind, string[]> = {
  ORDER: ["Dine in", "Takeaway", "GoFood", "GrabFood"],
  ITEM: ["Tanpa gula", "Es sedikit", "Pedas"],
};
const store = new Map<string, NoteTemplate[]>();
let seq = 0;

function rows(outletId: string, kind: NoteKind) {
  const key = `${outletId}:${kind}`;
  let list = store.get(key);
  if (!list) {
    list = defaults[kind].map((text) => ({ id: `tpl-${++seq}`, text }));
    store.set(key, list);
  }
  return list;
}

/** In-memory demo; resets on reload. */
export const mockNoteTemplates: NoteTemplateService = {
  list: async (outletId, kind) => [...rows(outletId, kind)],
  create: async (outletId, kind, text) => {
    const item = { id: `tpl-${++seq}`, text };
    rows(outletId, kind).push(item);
    return item;
  },
  update: async (id, text) => {
    for (const list of store.values()) {
      const item = list.find((entry) => entry.id === id);
      if (item) {
        item.text = text;
        return { ...item };
      }
    }
    throw new Error("Template tidak ditemukan.");
  },
  remove: async (id) => {
    for (const [key, list] of store) store.set(key, list.filter((entry) => entry.id !== id));
  },
};
