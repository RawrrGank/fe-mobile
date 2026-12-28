import { mockUnreadCount } from "@/mocks/notifications";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { auth } from "@/services/auth";
import { cashiers } from "@/services/cashiers";
import { ApiError, useMock } from "@/services/http";
import { pos, PRODUCT_PAGE_SIZE, stockMoveLabel, type ProductInput } from "@/services/pos";

/**
 * Katalog, stok, aktivasi, dan akun kasir pada mock POS. Status mock bersifat modul-global, jadi
 * setiap kasus memakai data bernama unik dan tidak bergantung pada urutan selain `activate`.
 */
const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};
let counter = 0;
const unique = (prefix: string) => `${prefix} ${++counter}`;
const toOwner = () => setMockActor(MOCK_OWNER);
const png = { uri: "file:///foto.png", fileName: "foto.png", sizeBytes: 1000 };

async function newProduct(overrides: Partial<ProductInput> = {}) {
  return pos.createProduct({ categoryId: "cat-kopi", name: unique("Produk"), sellPrice: 10_000, unit: "gelas", initialStock: 5, ...overrides });
}
const cashierLogin = (username = "k7q2.andi", password = "Kasir123!") =>
  auth.cashierLogin({ outletCode: "k7q2-01", username, password });

describe("pos (mode mock)", () => {
  beforeAll(() => {
    expect(useMock).toBe(true);
  });
  afterEach(toOwner);

  describe("aktivasi", () => {
    it("modul POS nonaktif menolak akses katalog (403)", async () => {
      expect(await failure(pos.categories())).toMatchObject({ status: 403, message: "Modul POS belum aktif." });
      expect(await pos.status()).toEqual({ posActive: false });
    });

    it("aktivasi oleh OWNER mengubah status", async () => {
      await expect(pos.activate()).resolves.toEqual({ posActive: true });
      await expect(pos.status()).resolves.toEqual({ posActive: true });
    });
  });

  describe("kategori", () => {
    beforeAll(async () => { await pos.activate(); });

    it("daftar kategori memuat productCount dan terurut abjad", async () => {
      const list = await pos.categories();
      expect(list.map((item) => item.name)).toEqual([...list.map((item) => item.name)].sort((a, b) => a.localeCompare(b, "id")));
      expect(list.find((item) => item.id === "cat-kopi")?.productCount).toBeGreaterThan(0);
    });

    it("nama kategori ganda (tidak peka huruf) ditolak 409, nama kosong atau > 50 karakter 422", async () => {
      const name = unique("Kategori");
      await pos.createCategory(name);
      expect(await failure(pos.createCategory(name.toUpperCase()))).toMatchObject({ status: 409, code: "CATEGORY_NAME_TAKEN" });
      expect(await failure(pos.createCategory("   "))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "name" })] });
      expect(await failure(pos.createCategory("x".repeat(51)))).toMatchObject({ status: 422 });
    });

    it("ganti nama tidak boleh bentrok dengan kategori lain, tetapi boleh ke namanya sendiri", async () => {
      const a = await pos.createCategory(unique("A"));
      const b = await pos.createCategory(unique("B"));
      expect(await failure(pos.renameCategory(b.id, a.name))).toMatchObject({ code: "CATEGORY_NAME_TAKEN" });
      await expect(pos.renameCategory(a.id, a.name)).resolves.toMatchObject({ name: a.name });
      expect(await failure(pos.renameCategory("tidak-ada", "X"))).toMatchObject({ status: 404 });
    });

    it("kategori berisi produk tidak bisa dihapus (409), kategori kosong bisa", async () => {
      expect(await failure(pos.deleteCategory("cat-kopi"))).toMatchObject({ status: 409, code: "CATEGORY_NOT_EMPTY" });
      const empty = await pos.createCategory(unique("Kosong"));
      await expect(pos.deleteCategory(empty.id)).resolves.toBeUndefined();
      expect(await failure(pos.deleteCategory(empty.id))).toMatchObject({ status: 404 });
    });

    it("salin katalog: sumber tanpa produk aktif ditolak dan tujuan tidak berubah (T2)", async () => {
      const list = async (outletId: string) => (await pos.products({ outletId, active: true, page: 1, size: 100 })).data;
      const [source, target] = [await list("o1"), await list("o2")];
      for (const item of source.filter((entry) => entry.productType === "BUNDLE")) await pos.setProductStatus(item.id, false);
      for (const item of source.filter((entry) => entry.productType !== "BUNDLE")) await pos.setProductStatus(item.id, false);
      expect(await failure(pos.copyCatalog("o1", "o2"))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "sourceOutletId" })] });
      expect((await list("o2")).map((item) => item.id)).toEqual(target.map((item) => item.id));
      for (const item of source.filter((entry) => entry.productType !== "BUNDLE")) await pos.setProductStatus(item.id, true);
      for (const item of source.filter((entry) => entry.productType === "BUNDLE")) await pos.setProductStatus(item.id, true);
    });

    it("salin katalog: outlet sama ditolak 422; outlet berbeda menyalin kategori dan produk aktif", async () => {
      expect(await failure(pos.copyCatalog("o1", "o1"))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "targetOutletId" })] });
      const result = await pos.copyCatalog("o1", "o2");
      expect(result.targetOutletId).toBe("o2");
      expect(result.productsCopied).toBeGreaterThan(0);
      const copied = await pos.products({ page: 1, outletId: "o2", size: 100 });
      expect(copied.data.length).toBe(result.productsCopied + (result.bundlesCopied ?? 0));
      expect(copied.data.every((item) => item.active && item.stockCurrent === 0)).toBe(true);
    });
  });

  describe("produk", () => {
    beforeAll(async () => { await pos.activate(); });

    it("membuat produk dengan stok awal dan mencatat riwayat 'Stok awal'", async () => {
      const created = await newProduct({ initialStock: 7, sku: unique("SKU") });
      expect(created).toMatchObject({ stockCurrent: 7, active: true, unlimitedStock: false });
      const history = await pos.stockHistory(created.id, 1);
      expect(history.data[0]).toMatchObject({ type: "IN", quantity: 7, stockBefore: 0, stockAfter: 7, note: "Stok awal" });
    });

    it("validasi field: nama kosong, harga < Rp1, satuan kosong, harga modal negatif", async () => {
      const error = await failure(newProduct({ name: " ", sellPrice: 0, unit: " ", costPrice: -1 }));
      expect(error.status).toBe(422);
      expect(error.details?.map((detail) => detail.field).sort()).toEqual(["costPrice", "name", "sellPrice", "unit"]);
    });

    it("stok awal negatif atau pecahan ditolak; kategori tidak ada -> 404; outletIds > 10 ditolak", async () => {
      expect(await failure(newProduct({ initialStock: -1 }))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "initialStock" })] });
      expect(await failure(newProduct({ initialStock: 1.5 }))).toMatchObject({ status: 422 });
      expect(await failure(newProduct({ categoryId: "tidak-ada" }))).toMatchObject({ status: 404 });
      expect(await failure(newProduct({ outletIds: [] }))).toMatchObject({ status: 422 });
      expect(await failure(newProduct({ outletIds: Array.from({ length: 11 }, (_, i) => `o${i}`) }))).toMatchObject({ status: 422 });
    });

    it("nama atau SKU ganda pada produk aktif di outlet yang sama ditolak 409", async () => {
      const first = await newProduct({ sku: unique("SKU") });
      expect(await failure(newProduct({ name: first.name.toUpperCase() }))).toMatchObject({ status: 409, code: "PRODUCT_NAME_TAKEN" });
      expect(await failure(newProduct({ sku: first.sku!.toLowerCase() }))).toMatchObject({ status: 409, code: "SKU_TAKEN" });
    });

    it("pencarian cocok pada nama dan SKU, filter kategori dan status aktif, paginasi", async () => {
      const sku = unique("CARI-SKU");
      const target = await newProduct({ sku });
      await expect(pos.products({ page: 1, search: sku.toLowerCase() })).resolves.toMatchObject({ data: [expect.objectContaining({ id: target.id })] });
      const byName = await pos.products({ page: 1, search: ` ${target.name.toUpperCase()} ` });
      expect(byName.data.map((item) => item.id)).toContain(target.id);

      const inactive = await pos.products({ page: 1, active: false, size: 100 });
      expect(inactive.data.length).toBeGreaterThan(0);
      expect(inactive.data.every((item) => !item.active)).toBe(true);

      const page = await pos.products({ page: 1, size: 2 });
      expect(page.data).toHaveLength(2);
      expect(page.meta).toMatchObject({ page: 1, perPage: 2 });
      expect(page.meta.totalPages).toBe(Math.ceil(page.meta.total / 2));
      expect(PRODUCT_PAGE_SIZE).toBe(20);
    });

    it("menonaktifkan lalu mengaktifkan kembali produk; aktivasi ditolak bila nama kini dipakai produk aktif lain", async () => {
      const item = await newProduct();
      await expect(pos.setProductStatus(item.id, false)).resolves.toMatchObject({ active: false });
      const twin = await pos.createProduct({ categoryId: item.categoryId, name: item.name, sellPrice: 1000, unit: "pcs" });
      expect(await failure(pos.setProductStatus(item.id, true))).toMatchObject({ status: 409, code: "PRODUCT_NAME_TAKEN" });
      await pos.deleteProduct(twin.id);
      await expect(pos.setProductStatus(item.id, true)).resolves.toMatchObject({ active: true });
    });

    it("produk yang sudah terjual tidak bisa dihapus (409 PRODUCT_HAS_SALES); produk baru bisa", async () => {
      expect(await failure(pos.deleteProduct("p-2"))).toMatchObject({ status: 409, code: "PRODUCT_HAS_SALES" });
      const fresh = await newProduct();
      await pos.deleteProduct(fresh.id);
      expect(await failure(pos.product(fresh.id))).toMatchObject({ status: 404 });
    });

    it("update produk: stok tak terbatas membersihkan stok; validasi tetap berlaku", async () => {
      const item = await newProduct({ initialStock: 3 });
      expect(await failure(pos.updateProduct(item.id, { categoryId: item.categoryId, name: "", sellPrice: 1, unit: "x" }))).toMatchObject({ status: 422 });
      const updated = await pos.updateProduct(item.id, { categoryId: item.categoryId, name: item.name, sellPrice: 12_000, unit: "gelas", unlimitedStock: true });
      expect(updated).toMatchObject({ sellPrice: 12_000, unlimitedStock: true, stockCurrent: 0 });
    });

    it("foto produk: maksimal 3 (409), PDF ditolak 415, hapus foto memperbarui urutan", async () => {
      const item = await newProduct();
      const images = [] as { id: string }[];
      for (let n = 0; n < 3; n += 1) images.push(await pos.uploadImage(item.id, png));
      expect(await failure(pos.uploadImage(item.id, png))).toMatchObject({ status: 409, code: "PRODUCT_IMAGE_LIMIT" });
      expect(await failure(pos.uploadImage(item.id, { ...png, fileName: "a.pdf" }))).toMatchObject({ status: 415 });
      expect(await failure(pos.uploadImage(item.id, { ...png, sizeBytes: 2 * 1024 * 1024 + 1 }))).toMatchObject({ status: 413 });
      await pos.deleteImage(item.id, images[0].id);
      const after = await pos.product(item.id);
      expect(after.images?.map((image) => image.position)).toEqual([1, 2]);
      expect(await failure(pos.deleteImage(item.id, "tidak-ada"))).toMatchObject({ status: 404 });
    });
  });

  describe("stok", () => {
    beforeAll(async () => { await pos.activate(); });

    it("stok masuk menambah saldo dan riwayat menyimpan sebelum/sesudah serta pelaku", async () => {
      const item = await newProduct({ initialStock: 5 });
      const updated = await pos.changeStock(item.id, { type: "IN", quantity: 3, note: " dari supplier " });
      expect(updated.stockCurrent).toBe(8);
      const [latest] = (await pos.stockHistory(item.id, 1)).data;
      expect(latest).toMatchObject({ type: "IN", quantity: 3, stockBefore: 5, stockAfter: 8, note: "dari supplier", actor: expect.not.stringContaining(MOCK_OWNER.name), actorName: MOCK_OWNER.name });
      expect(latest.outlet?.id).toBe("o1");
    });

    it("jumlah harus bilangan bulat bukan nol; stok masuk tidak boleh negatif", async () => {
      const item = await newProduct();
      for (const quantity of [0, 1.5, Number.NaN]) {
        expect(await failure(pos.changeStock(item.id, { type: "IN", quantity }))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "quantity" })] });
      }
      expect(await failure(pos.changeStock(item.id, { type: "IN", quantity: -1 }))).toMatchObject({ status: 422 });
    });

    it("koreksi wajib berisi catatan (422 field note)", async () => {
      const item = await newProduct();
      for (const note of [undefined, "", "   "]) {
        expect(await failure(pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -1, note }))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "note", code: "REQUIRED" })] });
      }
      await expect(pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -1, note: "Rusak" })).resolves.toMatchObject({ stockCurrent: 4 });
    });

    it("stok tidak boleh menjadi negatif (409 INSUFFICIENT_STOCK) dan saldo tidak berubah", async () => {
      const item = await newProduct({ initialStock: 2 });
      expect(await failure(pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -3, note: "Hilang" }))).toMatchObject({ status: 409, code: "INSUFFICIENT_STOCK" });
      await expect(pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -2, note: "Habis" })).resolves.toMatchObject({ stockCurrent: 0 });
      expect((await pos.product(item.id)).stockCurrent).toBe(0);
    });

    it("produk tanpa stok (tak terbatas) menolak perubahan stok (409 UNLIMITED_STOCK)", async () => {
      const item = await newProduct({ unlimitedStock: true, initialStock: 0 });
      expect(await failure(pos.changeStock(item.id, { type: "IN", quantity: 1 }))).toMatchObject({ status: 409, code: "UNLIMITED_STOCK" });
    });

    it("menurun melewati ambang menerbitkan satu notifikasi LOW_STOCK dan muncul di stok menipis", async () => {
      const item = await newProduct({ initialStock: 10, minStockThreshold: 5 });
      expect((await pos.lowStock()).some((entry) => entry.productId === item.id)).toBe(false);
      const before = mockUnreadCount();

      await pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -5, note: "Kadaluarsa" });
      expect(mockUnreadCount()).toBe(before + 1);
      await pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -1, note: "Kadaluarsa lagi" });
      expect(mockUnreadCount()).toBe(before + 1); // sudah menipis: tidak ada notifikasi kedua

      const low = await pos.lowStock();
      expect(low.find((entry) => entry.productId === item.id)).toMatchObject({ stockCurrent: 4, minStockThreshold: 5, outlet: expect.objectContaining({ id: "o1" }) });
    });

    it("lowStock dengan outletId membatasi ke outlet itu", async () => {
      const item = await newProduct({ initialStock: 1, minStockThreshold: 5 });
      expect((await pos.lowStock("o1")).map((entry) => entry.productId)).toContain(item.id);
      expect((await pos.lowStock("o2")).map((entry) => entry.productId)).not.toContain(item.id);
    });

    it("riwayat terpaginasi 20 per halaman dan berurut terbaru dulu", async () => {
      const item = await newProduct({ initialStock: 1 });
      for (let n = 0; n < 21; n += 1) await pos.changeStock(item.id, { type: "IN", quantity: 1 });
      const first = await pos.stockHistory(item.id, 1);
      const second = await pos.stockHistory(item.id, 2);
      expect(first.data).toHaveLength(20);
      expect(second.data).toHaveLength(2);
      expect(first.data[0].stockAfter).toBe(22);
      expect(first.meta).toMatchObject({ total: 22, totalPages: 2 });
    });

    it("label tipe mutasi stok", () => {
      expect(stockMoveLabel).toEqual({ IN: "Stok masuk", SALE: "Terjual", ADJUSTMENT: "Koreksi", RELEASE: "Reservasi dilepas", REFUND: "Refund" });
    });
  });

  describe("akun kasir", () => {
    beforeAll(async () => { await pos.activate(); });

    it("membuat kasir menghasilkan username k7q2.<nama>, password awal, dan wajib ganti password saat login", async () => {
      const { cashier, initialPassword } = await cashiers.create("Dewi Lestari", "o1");
      expect(cashier).toMatchObject({ name: "Dewi Lestari", username: "k7q2.dewilestari", active: true });
      expect(cashier.outlet).toMatchObject({ id: "o1" });
      expect(initialPassword).toMatch(/^Kasir\d{4}!$/);
      const session = await cashierLogin(cashier.username, initialPassword);
      expect(session.user).toMatchObject({ role: "CASHIER", mustChangePassword: true, username: cashier.username });
    });

    it("nama kembar menambah sufiks angka pada username; nama tidak valid ditolak", async () => {
      const first = await cashiers.create("Sari", "o1");
      const second = await cashiers.create("Sari", "o1");
      expect(second.cashier.username).toBe(`${first.cashier.username}2`);
      expect(await failure(cashiers.create("  ", "o1"))).toMatchObject({ status: 422 });
      expect(await failure(cashiers.create("x".repeat(51), "o1"))).toMatchObject({ status: 422 });
      expect(await failure(cashiers.create("Tanpa Outlet", "tidak-ada"))).toMatchObject({ status: 404, code: "OUTLET_NOT_FOUND" });
    });

    it("ganti password pertama: password lama salah, lemah, dan sama ditolak; setelah berhasil tidak wajib ganti lagi", async () => {
      const { cashier, initialPassword } = await cashiers.create("Ganti Pass", "o1");
      const session = await cashierLogin(cashier.username, initialPassword);
      const token = session.tokens.accessToken;
      const fields = async (oldPassword: string, next: string) =>
        (await failure(auth.changePassword(token, oldPassword, next))).details?.map((detail) => detail.field);
      expect(await fields("salah", "Baru12345!")).toEqual(["oldPassword"]);
      expect(await fields(initialPassword, "lemah")).toEqual(["newPassword"]);
      await auth.changePassword(token, initialPassword, "PasswordBaru1!");
      toOwner();
      const again = await cashierLogin(cashier.username, "PasswordBaru1!");
      expect(again.user.mustChangePassword).toBe(false);
      toOwner();
      expect(await failure(cashierLogin(cashier.username, initialPassword))).toMatchObject({ status: 401 });
    });

    it("kasir nonaktif tidak bisa login (403) dan bisa login lagi setelah diaktifkan", async () => {
      const { cashier, initialPassword } = await cashiers.create("Nonaktif", "o1");
      await cashiers.setStatus(cashier.id, false);
      expect(await failure(cashierLogin(cashier.username, initialPassword))).toMatchObject({ status: 403, message: expect.stringContaining("nonaktif") });
      await expect(cashiers.detail(cashier.id)).resolves.toMatchObject({ active: false });
      await cashiers.setStatus(cashier.id, true);
      await expect(cashierLogin(cashier.username, initialPassword)).resolves.toBeDefined();
    });

    it("reset password membuat password lama tidak berlaku, wajib ganti lagi, dan membuka kunci akun", async () => {
      const { cashier, initialPassword } = await cashiers.create("Reset", "o1");
      for (let n = 0; n < 5; n += 1) await failure(cashierLogin(cashier.username, "salah"));
      expect(await failure(cashierLogin(cashier.username, initialPassword))).toMatchObject({ status: 429, code: "ACCOUNT_LOCKED" });
      const reset = await cashiers.resetPassword(cashier.id);
      expect(reset.initialPassword).toMatch(/^Kasir\d{4}!$/);
      const session = await cashierLogin(cashier.username, reset.initialPassword!);
      expect(session.user.mustChangePassword).toBe(true);
    });

    it("rename, pindah outlet, riwayat login (terbaru dulu), dan daftar per outlet", async () => {
      const { cashier, initialPassword } = await cashiers.create("Pindah", "o1");
      await expect(cashiers.rename(cashier.id, " Pindah Baru ")).resolves.toMatchObject({ name: "Pindah Baru" });
      expect(await failure(cashiers.rename(cashier.id, ""))).toMatchObject({ status: 422 });
      await expect(cashiers.move(cashier.id, "o2")).resolves.toMatchObject({ outlet: expect.objectContaining({ id: "o2" }) });
      expect((await cashiers.list("o2")).map((item) => item.id)).toContain(cashier.id);
      expect((await cashiers.list("o1")).map((item) => item.id)).not.toContain(cashier.id);

      await auth.cashierLogin({ outletCode: "k7q2-02", username: cashier.username, password: initialPassword });
      toOwner();
      const logins = await cashiers.loginHistory(cashier.id, 1);
      expect(logins.data).toHaveLength(1);
      expect(logins.data[0].device).toBe("Perangkat demo");
      expect(await failure(cashiers.detail("tidak-ada"))).toMatchObject({ status: 404 });
    });

    it("kode outlet harus cocok dengan outlet kasir", async () => {
      expect(await failure(auth.cashierLogin({ outletCode: "k7q2-02", username: "k7q2.andi", password: "Kasir123!" }))).toMatchObject({ status: 401 });
    });
  });

  describe("hak akses kasir", () => {
    beforeAll(async () => { await pos.activate(); });

    it("kasir tidak bisa mengelola katalog, koreksi stok, atau daftar kasir (403) tetapi bisa stok masuk", async () => {
      const item = await newProduct({ initialStock: 1 });
      await cashierLogin();
      expect(await failure(pos.createCategory("Tidak boleh"))).toMatchObject({ status: 403 });
      expect(await failure(pos.deleteProduct(item.id))).toMatchObject({ status: 403 });
      expect(await failure(pos.changeStock(item.id, { type: "ADJUSTMENT", quantity: -1, note: "x" }))).toMatchObject({ status: 403 });
      expect(await failure(cashiers.list())).toMatchObject({ status: 403 });
      await expect(pos.changeStock(item.id, { type: "IN", quantity: 2 })).resolves.toMatchObject({ stockCurrent: 3 });
    });

    it("kasir hanya melihat produk dan stok outletnya sendiri, tanpa stockTotal", async () => {
      await cashierLogin();
      const list = await pos.products({ page: 1, size: 100, outletId: "o2" }); // outletId diabaikan untuk kasir
      expect(list.data.length).toBeGreaterThan(0);
      expect(list.data.every((item) => item.stockOutletId === "o1" && item.stockTotal === undefined)).toBe(true);
    });

    it("tidak bisa mengaktifkan atau menonaktifkan POS sebagai kasir", async () => {
      await cashierLogin();
      expect(await failure(pos.activate())).toMatchObject({ status: 403 });
      expect(await failure(pos.deactivate())).toMatchObject({ status: 403 });
    });
  });

  describe("penonaktifan POS", () => {
    it("menonaktifkan POS menonaktifkan semua kasir dan memblokir login kasir", async () => {
      await pos.activate();
      const { cashier, initialPassword } = await cashiers.create("Akhir", "o1");
      await expect(pos.deactivate()).resolves.toEqual({ posActive: false });
      expect(await failure(cashierLogin(cashier.username, initialPassword))).toMatchObject({ status: 403 });
      await pos.activate();
      await expect(cashiers.detail(cashier.id)).resolves.toMatchObject({ active: false });
    });
  });
});
