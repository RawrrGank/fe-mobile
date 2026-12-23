import { useMock } from "@/services/http";
import {
  cleanNoteTemplate,
  NOTE_MAX_LENGTH,
  NOTE_TEMPLATE_LIMIT,
  NOTE_TEMPLATE_MAX_LENGTH,
  noteKindLabel,
  noteTemplates,
  noteTemplatesAvailable,
} from "@/services/note-templates";

describe("note-templates: konstanta dan pembersihan", () => {
  it("batas panjang: catatan 40, template 20 (separuh agar bisa digabung), maksimal 20 template", () => {
    expect(NOTE_MAX_LENGTH).toBe(40);
    expect(NOTE_TEMPLATE_MAX_LENGTH).toBe(NOTE_MAX_LENGTH / 2);
    expect(NOTE_TEMPLATE_LIMIT).toBe(20);
    expect(noteKindLabel).toEqual({ ORDER: "Per bill", ITEM: "Per produk" });
  });

  it("cleanNoteTemplate memangkas dan merapatkan spasi", () => {
    expect(cleanNoteTemplate("  Tanpa   gula \n")).toBe("Tanpa gula");
    expect(cleanNoteTemplate("x".repeat(20))).toHaveLength(20);
  });

  it("menolak kosong, lebih dari 20 karakter, dan koma (pemisah saat digabung)", () => {
    expect(() => cleanNoteTemplate("   ")).toThrow("Tulis catatan template terlebih dahulu.");
    expect(() => cleanNoteTemplate("x".repeat(21))).toThrow("Maksimal 20 karakter.");
    expect(() => cleanNoteTemplate("pedas, manis")).toThrow("Jangan pakai koma di dalam template.");
  });

  it("panjang dihitung setelah spasi dirapatkan", () => {
    expect(cleanNoteTemplate(`${"a".repeat(10)}      ${"b".repeat(9)}`)).toBe(`${"a".repeat(10)} ${"b".repeat(9)}`);
  });
});

describe("note-templates (mode mock)", () => {
  beforeAll(() => {
    expect(useMock).toBe(true);
    expect(noteTemplatesAvailable).toBe(true);
  });

  it("outlet baru mendapat preset bawaan per jenis catatan", async () => {
    expect((await noteTemplates.list("o-a", "ORDER")).map((item) => item.text)).toEqual(["Dine in", "Takeaway", "GoFood", "GrabFood"]);
    expect((await noteTemplates.list("o-a", "ITEM")).map((item) => item.text)).toEqual(["Tanpa gula", "Es sedikit", "Pedas"]);
  });

  it("template disimpan per outlet dan per jenis", async () => {
    const created = await noteTemplates.create("o-b", "ITEM", "Extra shot");
    expect(created.text).toBe("Extra shot");
    expect((await noteTemplates.list("o-b", "ITEM")).map((item) => item.text)).toContain("Extra shot");
    expect((await noteTemplates.list("o-b", "ORDER")).map((item) => item.text)).not.toContain("Extra shot");
    expect((await noteTemplates.list("o-c", "ITEM")).map((item) => item.text)).not.toContain("Extra shot");
  });

  it("update mengubah teks; id tidak dikenal melempar error", async () => {
    const created = await noteTemplates.create("o-d", "ORDER", "Lama");
    await expect(noteTemplates.update(created.id, "Baru")).resolves.toEqual({ id: created.id, text: "Baru" });
    expect((await noteTemplates.list("o-d", "ORDER")).find((item) => item.id === created.id)?.text).toBe("Baru");
    await expect(noteTemplates.update("tidak-ada", "x")).rejects.toThrow("Template tidak ditemukan.");
  });

  it("hapus menghilangkan template dan aman dipanggil untuk id yang tidak ada", async () => {
    const created = await noteTemplates.create("o-e", "ORDER", "Sementara");
    await noteTemplates.remove(created.id);
    expect((await noteTemplates.list("o-e", "ORDER")).map((item) => item.id)).not.toContain(created.id);
    await expect(noteTemplates.remove("tidak-ada")).resolves.toBeUndefined();
  });

  it("list mengembalikan salinan: mengubah hasil tidak mengubah penyimpanan", async () => {
    const list = await noteTemplates.list("o-f", "ORDER");
    list.pop();
    expect(await noteTemplates.list("o-f", "ORDER")).toHaveLength(4);
  });
});

describe("note-templates: batas jumlah di service", () => {
  it("menolak template ke-21 pada outlet dan jenis yang sama, jenis/outlet lain tetap boleh", async () => {
    const existing = (await noteTemplates.list("o-limit", "ITEM")).length;
    for (let i = existing; i < NOTE_TEMPLATE_LIMIT; i++) await noteTemplates.create("o-limit", "ITEM", `T${i}`);
    expect(await noteTemplates.list("o-limit", "ITEM")).toHaveLength(NOTE_TEMPLATE_LIMIT);
    await expect(noteTemplates.create("o-limit", "ITEM", "Lebih")).rejects.toThrow("Maksimal 20 template per jenis.");
    await expect(noteTemplates.create("o-limit", "ORDER", "Boleh")).resolves.toMatchObject({ text: "Boleh" });
    await expect(noteTemplates.create("o-lain", "ITEM", "Boleh")).resolves.toMatchObject({ text: "Boleh" });
  });
});
