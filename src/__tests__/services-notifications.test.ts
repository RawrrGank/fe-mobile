import { mockUnreadCount, pushMockNotification } from "@/mocks/notifications";
import { ApiError, useMock } from "@/services/http";
import { notifications, notificationTarget, notificationTypes, NOTIFICATION_PAGE_SIZE, type AppNotification } from "@/services/notifications";
import { queryClient } from "@/lib/query-client";

/**
 * Catatan: `mockNotifications.list` (dan `read` untuk notifikasi settlement) memakai `import()` dinamis
 * yang tidak didukung runtime Jest saat ini (tanpa --experimental-vm-modules), jadi tidak dites di sini.
 */
const target = (item: Partial<AppNotification> & Pick<AppNotification, "type">) => notificationTarget({ link: null, paymentId: null, ...item });

describe("notifications (mode mock)", () => {
  beforeAll(() => {
    expect(useMock).toBe(true);
  });

  it("konstanta: ukuran halaman dan daftar tipe", () => {
    expect(NOTIFICATION_PAGE_SIZE).toBe(20);
    expect(notificationTypes).toHaveLength(11);
    expect(notificationTypes).toEqual(expect.arrayContaining(["PAYMENT_RECEIVED", "LOW_STOCK", "SETTLEMENT_SUCCESS", "SETTLEMENT_FAILED", "OUTLET_CHANGED"]));
  });

  it("baca satu mengurangi badge, mengembalikan item terbaca; id tidak dikenal -> 404; baca semua melaporkan jumlah", async () => {
    const unread = mockUnreadCount();
    expect(unread).toBeGreaterThanOrEqual(2);
    await expect(notifications.read("ntf-3")).resolves.toMatchObject({ id: "ntf-3", read: true });
    expect(mockUnreadCount()).toBe(unread - 1);
    await notifications.read("ntf-3"); // idempoten
    expect(mockUnreadCount()).toBe(unread - 1);
    await expect(notifications.read("tidak-ada")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
    await expect(notifications.read("tidak-ada")).rejects.toBeInstanceOf(ApiError);

    await expect(notifications.readAll()).resolves.toEqual({ updated: unread - 1 });
    expect(mockUnreadCount()).toBe(0);
    await expect(notifications.readAll()).resolves.toEqual({ updated: 0 });
  });

  it("notifikasi baru masuk sebagai belum dibaca", () => {
    const before = mockUnreadCount();
    pushMockNotification({ type: "LOW_STOCK", title: "Stok menipis", body: "x", link: null });
    expect(mockUnreadCount()).toBe(before + 1);
  });
});

describe("notificationTarget", () => {
  it("PAYMENT_RECEIVED: paymentId valid diutamakan atas link", () => {
    expect(target({ type: "PAYMENT_RECEIVED", paymentId: "pay_1", link: "/payments/lain" })).toEqual({ pathname: "/transactions/[id]", params: { id: "pay_1" } });
  });

  it.each([
    ["/payments/TRX0", "TRX0"],
    ["/transactions/abc-1/", "abc-1"],
    ["/mutasi/xyz", "xyz"],
    ["wondrmerchant://payments/APP1", "APP1"],
    ["wondrmerchant:///payments/APP2", "APP2"],
    ["https://wondr.example/payments/WEB1?x=1", "WEB1"],
    ["/payments/detail?paymentId=Q1", "Q1"],
    ["/payments?id=Z9", "Z9"],
    ["/payments/detail?paymentId=bad id&id=Z8", "Z8"],
  ])("PAYMENT_RECEIVED: link %s -> id %s", (link, id) => {
    expect(target({ type: "PAYMENT_RECEIVED", link })).toEqual({ pathname: "/transactions/[id]", params: { id } });
  });

  it.each([
    [{ paymentId: "a/b" }], [{ link: null }], [{ link: "" }], [{ link: "   " }], [{ link: "/mutasi" }], [{ link: "/settlements/1" }],
    [{ link: "javascript:alert(1)//payments/x" }], [{ link: "ftp://host/payments/x" }], [{ link: "/payments/a%20b" }], [{ link: "/payments/%E0%A4%A" }],
  ])("PAYMENT_RECEIVED tanpa tujuan valid %j -> null", (item) => {
    expect(target({ type: "PAYMENT_RECEIVED", ...item })).toBeNull();
  });

  it("PAYMENT_NEEDS_REVIEW membuka detail transaksi; tipe yang belum dikenal tidak membuka status pendaftaran", () => {
    expect(target({ type: "PAYMENT_NEEDS_REVIEW", link: "/payments/p9" })).toEqual({ pathname: "/transactions/[id]", params: { id: "p9" } });
    expect(target({ type: "TIPE_BARU" as never, link: "/payments/p9" })).toBeNull();
  });

  it("SETTLEMENT_*: hanya link /settlements/<id> yang valid", () => {
    for (const type of ["SETTLEMENT_SUCCESS", "SETTLEMENT_FAILED"] as const) {
      expect(target({ type, link: "/settlements/STL-o1-1" })).toEqual({ pathname: "/settlements/[id]", params: { id: "STL-o1-1" } });
      expect(target({ type, link: "/settlements/a/b" })).toBeNull();
      expect(target({ type, link: "/payments/STL" })).toBeNull();
      expect(target({ type })).toBeNull();
    }
  });

  it("OUTLET_CHANGED: membatalkan cache outlet lalu membuka detail atau daftar outlet", () => {
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");
    expect(target({ type: "OUTLET_CHANGED", link: "/outlets/o2" })).toEqual({ pathname: "/outlets/[id]", params: { id: "o2" } });
    expect(target({ type: "OUTLET_CHANGED" })).toBe("/outlets");
    expect(target({ type: "OUTLET_CHANGED", link: "/outlets/a/b" })).toBe("/outlets");
    expect(invalidate).toHaveBeenCalledTimes(3);
    invalidate.mockRestore();
  });

  it("LOW_STOCK: membuka produk dengan outlet; outlet tidak valid dibuang; selain itu daftar produk", () => {
    expect(target({ type: "LOW_STOCK", link: "/pos/products/p-1?outletId=o1" })).toEqual({ pathname: "/pos/products/[id]", params: { id: "p-1", outletId: "o1" } });
    expect(target({ type: "LOW_STOCK", link: "/pos/products/p-1" })).toEqual({ pathname: "/pos/products/[id]", params: { id: "p-1", outletId: undefined } });
    expect(target({ type: "LOW_STOCK", link: "/pos/products/p-1?outletId=o 1/../x" })).toEqual({ pathname: "/pos/products/[id]", params: { id: "p-1", outletId: undefined } });
    expect(target({ type: "LOW_STOCK", link: "/pos/products/p 1" })).toBe("/pos/products");
    expect(target({ type: "LOW_STOCK" })).toBe("/pos/products");
  });

  it.each(["APPLICATION_SUBMITTED", "APPLICATION_IN_REVIEW", "APPLICATION_NEED_REVISION", "APPLICATION_APPROVED", "APPLICATION_REJECTED"] as const)(
    "%s membuka status pengajuan", (type) => {
      expect(target({ type })).toEqual({ pathname: "/onboarding/status", params: { source: "notification" } });
    });
});
