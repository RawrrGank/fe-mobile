/**
 * Notifikasi settlement mock: `mockNotifications.list` memuat `./settlements` lewat `import()` dinamis.
 * Modul tujuan di-jest.mock dengan factory sehingga babel mengubah import() menjadi require.
 */
import { mockNotifications } from "@/mocks/notifications";

const mockList = jest.fn();
jest.mock("@/mocks/settlements", () => ({ mockSettlements: { list: (...args: unknown[]) => mockList(...args) } }));

describe("notifikasi settlement mock (import dinamis)", () => {
  it("list menautkan notifikasi settlement ke settlement SUCCESS terbaru", async () => {
    mockList.mockResolvedValue({
      data: [{ id: "STL-1", netAmount: 150_000, createdAt: "2026-01-01T03:00:00.000Z", outlet: { name: "Kopi Satu" } }],
    });
    const page = await mockNotifications.list({ page: 1 });
    const item = page.data.find((entry) => entry.type === "SETTLEMENT_SUCCESS")!;
    expect(item.link).toBe("/settlements/STL-1");
    expect(item.body).toMatch(/dicairkan untuk Kopi Satu\.$/);
    expect(item.createdAt).toBe("2026-01-01T03:00:00.000Z");
    expect(mockList).toHaveBeenCalledWith(expect.objectContaining({ status: "SUCCESS", size: 1 }));
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it("pemanggilan berikutnya memakai hasil yang sudah ditautkan (tanpa memuat ulang)", async () => {
    await mockNotifications.list({ page: 1 });
    await expect(mockNotifications.read("ntf-4")).resolves.toMatchObject({ id: "ntf-4", read: true, link: "/settlements/STL-1" });
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it("list: unreadOnly, urutan terbaru dulu, dan paginasi 20 per halaman", async () => {
    const all = await mockNotifications.list({ page: 1 });
    expect(all.meta).toMatchObject({ page: 1, perPage: 20 });
    const times = all.data.map((entry) => entry.createdAt);
    expect([...times].sort().reverse()).toEqual(times);
    const unread = await mockNotifications.list({ page: 1, unreadOnly: true });
    expect(unread.data.every((entry) => !entry.read)).toBe(true);
    expect((await mockNotifications.list({ page: 9 })).data).toEqual([]);
  });
});
