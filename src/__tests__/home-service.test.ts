import { home } from "@/services/home";

describe("home service (mock kontrak)", () => {
  it("memuat pembayaran sukses maksimal 5, badge notifikasi, dan status POS", async () => {
    const data = await home.load(null);
    expect(data.payments.length).toBeLessThanOrEqual(5);
    expect(data.payments.every((item) => item.status === "SUCCESS")).toBe(true);
    expect(typeof data.unread).toBe("number");
    expect(typeof data.posActive).toBe("boolean");
  });

  it("memfilter pembayaran berdasarkan outlet", async () => {
    const all = await home.load(null);
    const outletId = all.payments[0]?.outletId;
    if (!outletId) return;
    const filtered = await home.load(outletId);
    expect(filtered.payments.every((item) => item.outletId === outletId)).toBe(true);
  });
});
