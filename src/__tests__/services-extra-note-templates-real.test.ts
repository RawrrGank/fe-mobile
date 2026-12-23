/** note-templates mode real: Firestore di-mock (firebase/firestore dan getDb), termasuk import() dinamis. */
const mockFs = {
  getDocs: jest.fn(),
  limit: jest.fn((count: number) => ({ l: count })),
  serverTimestamp: jest.fn(() => "server-time"),
  query: jest.fn((...args: unknown[]) => ({ q: args })),
  collection: jest.fn((...args: unknown[]) => ({ c: args })),
  where: jest.fn((...args: unknown[]) => ({ w: args })),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn((...args: unknown[]) => ({ d: args })),
};
jest.mock("firebase/firestore", () => mockFs);
const mockGetDb = jest.fn();
let mockConfigured = true;
jest.mock("@/lib/firebase", () => ({
  get firebaseConfigured() { return mockConfigured; },
  getDb: () => mockGetDb(),
}));

function load(useMock: boolean, configured = true) {
  process.env.EXPO_PUBLIC_USE_MOCK = String(useMock);
  mockConfigured = configured;
  let m!: typeof import("@/services/note-templates");
  jest.isolateModules(() => { m = require("@/services/note-templates"); });
  return m;
}

const db = { name: "db" };
beforeEach(() => {
  jest.clearAllMocks();
  mockGetDb.mockResolvedValue(db);
});
afterAll(() => { process.env.EXPO_PUBLIC_USE_MOCK = "true"; });

describe("note-templates (mode real, Firestore)", () => {
  it("noteTemplatesAvailable: real butuh Firebase terkonfigurasi", () => {
    expect(load(false, true).noteTemplatesAvailable).toBe(true);
    expect(load(false, false).noteTemplatesAvailable).toBe(false);
    expect(load(true, false).noteTemplatesAvailable).toBe(true);
  });

  it("list memfilter outlet+jenis dan mengurutkan di klien menurut createdAt, tanpa field createdAt", async () => {
    const { noteTemplates } = load(false);
    const entry = (id: string, data: Record<string, unknown>) => ({ id, data: () => data });
    mockFs.getDocs.mockResolvedValue({
      docs: [entry("b", { text: "Kedua", createdAt: 20 }), entry("a", { text: "Pertama", createdAt: 10 }), entry("c", {})],
    });
    await expect(noteTemplates.list("o1", "ORDER")).resolves.toEqual([
      { id: "c", text: "" }, { id: "a", text: "Pertama" }, { id: "b", text: "Kedua" },
    ]);
    expect(mockFs.collection).toHaveBeenCalledWith(db, "noteTemplates");
    expect(mockFs.where).toHaveBeenCalledWith("outletId", "==", "o1");
    expect(mockFs.where).toHaveBeenCalledWith("kind", "==", "ORDER");
    expect(mockFs.limit).toHaveBeenCalledWith(25);
  });

  it("create menambah dokumen dengan outletId, kind, text, createdAt/updatedAt", async () => {
    const { noteTemplates } = load(false);
    mockFs.getDocs.mockResolvedValue({ docs: [] });
    mockFs.addDoc.mockResolvedValue({ id: "new-1" });
    await expect(noteTemplates.create("o1", "ITEM", "Pedas")).resolves.toEqual({ id: "new-1", text: "Pedas" });
    expect(mockFs.addDoc).toHaveBeenCalledWith(expect.anything(), { outletId: "o1", kind: "ITEM", text: "Pedas", createdAt: "server-time", updatedAt: "server-time" });
  });

  it("create ditolak bila outlet sudah punya 20 template sejenis, tanpa menulis dokumen", async () => {
    const { noteTemplates, NOTE_TEMPLATE_LIMIT } = load(false);
    mockFs.getDocs.mockResolvedValue({
      docs: Array.from({ length: NOTE_TEMPLATE_LIMIT }, (_, i) => ({ id: `d${i}`, data: () => ({ text: `T${i}`, createdAt: i }) })),
    });
    await expect(noteTemplates.create("o1", "ITEM", "Lebih")).rejects.toThrow("Maksimal 20 template per jenis.");
    expect(mockFs.addDoc).not.toHaveBeenCalled();
  });

  it("update mengubah text + updatedAt; remove menghapus dokumen", async () => {
    const { noteTemplates } = load(false);
    await expect(noteTemplates.update("t1", "Baru", "o1")).resolves.toEqual({ id: "t1", text: "Baru" });
    expect(mockFs.doc).toHaveBeenCalledWith(db, "noteTemplates", "t1");
    expect(mockFs.updateDoc).toHaveBeenCalledWith(expect.anything(), { text: "Baru", updatedAt: "server-time" });
    await expect(noteTemplates.remove("t1", "o1")).resolves.toBeUndefined();
    expect(mockFs.deleteDoc).toHaveBeenCalledTimes(1);
  });

  it("mengurutkan campuran dokumen lama (milidetik) dan baru (Timestamp)", async () => {
    const { noteTemplates } = load(false);
    const entry = (id: string, createdAt: unknown) => ({ id, data: () => ({ text: id, createdAt }) });
    mockFs.getDocs.mockResolvedValue({ docs: [entry("baru", { toMillis: () => 20 }), entry("lama", 10)] });
    await expect(noteTemplates.list("o1", "ORDER")).resolves.toEqual([{ id: "lama", text: "lama" }, { id: "baru", text: "baru" }]);
  });

  it.each([["   "], ["a,b"], ["x".repeat(21)]])("teks tidak valid (%j) ditolak service tanpa menyentuh Firestore", async (text) => {
    const { noteTemplates } = load(false);
    await expect(noteTemplates.create("o1", "ITEM", text)).rejects.toThrow();
    await expect(noteTemplates.update("t1", text, "o1")).rejects.toThrow();
    expect(mockFs.addDoc).not.toHaveBeenCalled();
    expect(mockFs.updateDoc).not.toHaveBeenCalled();
  });

  it("getDb gagal (Firebase belum dikonfigurasi) merambat sebagai error", async () => {
    const { noteTemplates } = load(false, false);
    mockGetDb.mockRejectedValue(new Error("Firebase belum dikonfigurasi."));
    await expect(noteTemplates.list("o1", "ORDER")).rejects.toThrow("Firebase belum dikonfigurasi.");
    await expect(noteTemplates.create("o1", "ORDER", "x")).rejects.toThrow("Firebase belum dikonfigurasi.");
    expect(mockFs.getDocs).not.toHaveBeenCalled();
  });
});
