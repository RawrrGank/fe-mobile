import { mockUnreadCount } from "@/mocks/notifications";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { ApiError, useMock } from "@/services/http";
import { outlets, outletQuery, type OutletChange, type OutletFields } from "@/services/outlets";
import { payments } from "@/services/payments";

const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};
let counter = 0;
const fields = (overrides: Partial<OutletFields> = {}): OutletFields => ({
  name: `Outlet Uji ${++counter}`, displayNameQris: `OUTLET UJI ${counter}`, address: "Jl. Uji No. 1", cityCode: "3174", location: { lat: -6.2, lng: 106.8 }, ...overrides,
});
const create = (overrides: Partial<OutletFields> = {}, account = "account-1"): OutletChange => ({ type: "CREATE", data: { ...fields(overrides), settlementAccountId: account } });
const OTP = "123456";
async function apply(change: OutletChange) {
  const pending = await outlets.request(change);
  return outlets.confirm(pending.changeId, OTP);
}

beforeAll(() => {
  expect(useMock).toBe(true);
});
afterEach(() => {
  jest.useRealTimers();
  setMockActor(MOCK_OWNER);
});

describe("outletQuery", () => {
  it("kosong untuk tanpa outlet atau 'all'; ter-encode untuk id lain", () => {
    expect(outletQuery()).toBe("");
    expect(outletQuery("all")).toBe("");
    expect(outletQuery("o 1")).toBe("?outletId=o%201");
  });
});

describe("outlets (mode mock): baca", () => {
  it("daftar memuat dua outlet aktif, bisa difilter status, dan jumlah kasir terhitung", async () => {
    const list = await outlets.list();
    expect(list.map((outlet) => outlet.id)).toEqual(expect.arrayContaining(["o1", "o2"]));
    expect((await outlets.list("INACTIVE")).every((outlet) => outlet.status === "INACTIVE")).toBe(true);
    expect(list.find((outlet) => outlet.id === "o1")!.cashierCount).toBeGreaterThanOrEqual(1);
  });

  it("detail memuat NMID, QR statis, kasir; id tidak dikenal -> 404 OUTLET_NOT_FOUND", async () => {
    await expect(outlets.detail("o1")).resolves.toMatchObject({ nmid: "ID1026034471823", qrString: expect.stringContaining("ID1026034471823"), cashiers: expect.any(Array), version: expect.any(Number) });
    expect(await failure(outlets.detail("tidak-ada"))).toMatchObject({ status: 404, code: "OUTLET_NOT_FOUND" });
  });

  it("rekening yang memenuhi syarat memuat outlet pemakainya", async () => {
    const accounts = await outlets.eligibleAccounts();
    expect(accounts.map((account) => account.id)).toEqual(["account-1", "account-2"]);
    expect(accounts[0].usedByOutlets.map((outlet) => outlet.id)).toContain("o1");
  });
});

describe("outlets (mode mock): permintaan perubahan dan OTP", () => {
  it("hanya OWNER yang boleh meminta perubahan (403)", async () => {
    setMockActor({ id: "csh", role: "CASHIER", name: "Kasir", outletId: "o1" });
    expect(await failure(outlets.request(create()))).toMatchObject({ status: 403 });
  });

  it("validasi: nama 3-40 karakter, nama QRIS, alamat, dan koordinat", async () => {
    const cases: Partial<OutletFields>[] = [
      { name: "ab" }, { name: "x".repeat(41) }, { displayNameQris: "" }, { displayNameQris: "x".repeat(26) }, { displayNameQris: "NAMA@#" },
      { address: "  " }, { address: "x".repeat(501) }, { location: { lat: 91, lng: 0 } }, { location: { lat: 0, lng: 181 } }, { location: { lat: Number.NaN, lng: 0 } },
    ];
    for (const overrides of cases) {
      expect(await failure(outlets.request(create(overrides)))).toMatchObject({ status: 422, code: "VALIDATION_ERROR" });
    }
  });

  it("nama outlet ganda (tidak peka huruf) -> 409; rekening tidak tersedia -> 422", async () => {
    expect(await failure(outlets.request(create({ name: "kopi senja – tebet" })))).toMatchObject({ status: 409, code: "OUTLET_NAME_ALREADY_USED" });
    expect(await failure(outlets.request(create({}, "account-x")))).toMatchObject({ status: 422, code: "BANK_ACCOUNT_NOT_OWNED" });
  });

  it("permintaan sah mengembalikan changeId, ringkasan, email tersamar, dan kedaluwarsa 5 menit", async () => {
    jest.useFakeTimers({ now: Date.now() });
    const pending = await outlets.request(create());
    expect(pending).toMatchObject({ type: "CREATE", outletId: null, emailMasked: "ri***@contoh.id", summary: expect.stringContaining("Tambah outlet") });
    expect(Date.parse(pending.expiresAt) - Date.now()).toBe(5 * 60_000);
  });

  it("OTP salah ditolak; lima kali salah membatalkan permintaan; permintaan hilang -> 404", async () => {
    const pending = await outlets.request(create());
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      expect(await failure(outlets.confirm(pending.changeId, "000000"))).toMatchObject({ status: 422, code: "OTP_INVALID", message: "Kode OTP salah." });
    }
    expect(await failure(outlets.confirm(pending.changeId, "000000"))).toMatchObject({ code: "OTP_INVALID", message: expect.stringContaining("Batas percobaan") });
    expect(await failure(outlets.confirm(pending.changeId, OTP))).toMatchObject({ status: 404, code: "OUTLET_CHANGE_NOT_FOUND" });
  });

  it("OTP kedaluwarsa setelah 5 menit; kirim ulang untuk permintaan kedaluwarsa -> 404", async () => {
    jest.useFakeTimers({ now: Date.now() });
    const first = await outlets.request(create());
    jest.setSystemTime(Date.now() + 5 * 60_000 + 1);
    expect(await failure(outlets.confirm(first.changeId, OTP))).toMatchObject({ status: 422, code: "OTP_EXPIRED" });
    const second = await outlets.request(create());
    jest.setSystemTime(Date.now() + 5 * 60_000 + 1);
    expect(await failure(outlets.resend(second.changeId))).toMatchObject({ status: 404, code: "OUTLET_CHANGE_NOT_FOUND" });
  });

  it("kirim ulang memperpanjang masa berlaku, maksimal 3 kali per 15 menit (429 OTP_RESEND_LIMIT)", async () => {
    jest.useFakeTimers({ now: Date.now() });
    const pending = await outlets.request(create());
    jest.setSystemTime(Date.now() + 60_000);
    const extended = await outlets.resend(pending.changeId);
    expect(Date.parse(extended.expiresAt)).toBeGreaterThan(Date.parse(pending.expiresAt));
    await outlets.resend(pending.changeId);
    await outlets.resend(pending.changeId);
    expect(await failure(outlets.resend(pending.changeId))).toMatchObject({ status: 429, code: "OTP_RESEND_LIMIT" });
  });

  it("batalkan menghapus permintaan; permintaan baru untuk outlet yang sama menggantikan yang lama", async () => {
    const created = await apply(create());
    const first = await outlets.request({ type: "UPDATE", outletId: created.id, data: { address: "Alamat A" } });
    const second = await outlets.request({ type: "UPDATE", outletId: created.id, data: { address: "Alamat B" } });
    expect(await failure(outlets.confirm(first.changeId, OTP))).toMatchObject({ status: 404 });
    await outlets.cancel(second.changeId);
    expect(await failure(outlets.confirm(second.changeId, OTP))).toMatchObject({ status: 404 });
    expect(await failure(outlets.cancel("tidak-ada"))).toMatchObject({ status: 404 });
  });
});

describe("outlets (mode mock): penerapan perubahan", () => {
  it("CREATE membuat outlet aktif dengan kode, NMID, rekening, versi 1, riwayat, dan notifikasi", async () => {
    const unread = mockUnreadCount();
    const created = await apply(create({ name: "Cabang Baru" }, "account-2"));
    expect(created).toMatchObject({ name: "Cabang Baru", status: "ACTIVE", isPrimary: false, version: 1, settlementAccount: { id: "account-2" }, cityName: "Jakarta Selatan" });
    expect(created.code).toMatch(/^k7q2-\d{2}$/);
    expect(created.nmid).toMatch(/^ID\d{13}$/);
    expect(mockUnreadCount()).toBe(unread + 1);
    const history = await outlets.history(created.id, 1);
    expect(history.data[0]).toMatchObject({ changeType: "CREATE", actorName: "Pemilik", otpVerifiedAt: expect.any(String) });
    expect((await outlets.list()).map((outlet) => outlet.id)).toContain(created.id);
  });

  it("UPDATE menaikkan versi, menyimpan before/after di riwayat, dan memperbarui QR statis", async () => {
    const created = await apply(create());
    const updated = await apply({ type: "UPDATE", outletId: created.id, data: { displayNameQris: "NAMA BARU", address: "Alamat baru" } });
    expect(updated).toMatchObject({ version: 2, displayNameQris: "NAMA BARU", address: "Alamat baru" });
    expect(updated.qrString).toContain("NAMA BARU");
    const [entry] = (await outlets.history(created.id, 1)).data;
    expect(entry).toMatchObject({ changeType: "UPDATE", before: { address: "Jl. Uji No. 1" }, after: { address: "Alamat baru" } });
  });

  it("CHANGE_ACCOUNT mengganti rekening dan mencatat rekening sebelumnya", async () => {
    const created = await apply(create({}, "account-1"));
    const updated = await apply({ type: "CHANGE_ACCOUNT", outletId: created.id, data: { settlementAccountId: "account-2" } });
    expect(updated.settlementAccount?.id).toBe("account-2");
    const [entry] = (await outlets.history(created.id, 1)).data;
    expect(entry.before).toMatchObject({ settlementAccount: { id: "account-1" } });
  });

  it("nonaktifkan lalu aktifkan; outlet nonaktif menolak QRIS dinamis (409 OUTLET_INACTIVE)", async () => {
    const created = await apply(create());
    await expect(apply({ type: "DEACTIVATE", outletId: created.id })).resolves.toMatchObject({ status: "INACTIVE" });
    expect(await failure(payments.create(10_000, undefined, created.id))).toMatchObject({ status: 409, code: "OUTLET_INACTIVE" });
    await expect(apply({ type: "ACTIVATE", outletId: created.id })).resolves.toMatchObject({ status: "ACTIVE" });
    await expect(payments.create(10_000, undefined, created.id)).resolves.toMatchObject({ status: "PENDING" });
  });

  it("outlet dengan pembayaran QRIS pending tidak bisa dinonaktifkan (409)", async () => {
    const created = await apply(create());
    await payments.create(10_000, undefined, created.id);
    expect(await failure(outlets.request({ type: "DEACTIVATE", outletId: created.id }))).toMatchObject({ status: 409, code: "OUTLET_HAS_PENDING_PAYMENTS" });
  });

  it("hanya permintaan terbaru per outlet yang bisa dikonfirmasi; yang lama menjadi 404", async () => {
    const created = await apply(create());
    const stale = await outlets.request({ type: "UPDATE", outletId: created.id, data: { address: "Lama" } });
    const fresh = await outlets.request({ type: "UPDATE", outletId: created.id, data: { address: "Baru" } });
    await expect(outlets.confirm(fresh.changeId, OTP)).resolves.toMatchObject({ address: "Baru", version: 2 });
    expect(await failure(outlets.confirm(stale.changeId, OTP))).toMatchObject({ status: 404, code: "OUTLET_CHANGE_NOT_FOUND" });
  });

  it("maksimal 10 outlet (409 OUTLET_LIMIT_REACHED)", async () => {
    let total = (await outlets.list()).length;
    while (total < 10) {
      await apply(create());
      total += 1;
    }
    expect(await failure(outlets.request(create()))).toMatchObject({ status: 409, code: "OUTLET_LIMIT_REACHED" });
  });

  it("outlet aktif terakhir tidak bisa dinonaktifkan (409 LAST_ACTIVE_OUTLET)", async () => {
    // selesaikan semua QRIS pending lebih dulu agar hanya aturan outlet terakhir yang diuji
    for (const outlet of await outlets.list()) {
      for (let page = 1, pages = 1; page <= pages; page += 1) {
        const pending = await payments.list({ page, status: "PENDING", outletId: outlet.id });
        pages = pending.meta.totalPages;
        for (const payment of pending.data) await payments.cancel(payment.id);
      }
    }
    for (const outlet of (await outlets.list("ACTIVE")).filter((entry) => entry.id !== "o1")) {
      await expect(apply({ type: "DEACTIVATE", outletId: outlet.id })).resolves.toMatchObject({ status: "INACTIVE" });
    }
    expect((await outlets.list("ACTIVE")).map((outlet) => outlet.id)).toEqual(["o1"]);
    expect(await failure(outlets.request({ type: "DEACTIVATE", outletId: "o1" }))).toMatchObject({ status: 409, code: "LAST_ACTIVE_OUTLET" });
  });
});
