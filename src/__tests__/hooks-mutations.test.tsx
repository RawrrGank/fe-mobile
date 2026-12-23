import { act, renderHook } from "@testing-library/react-native";

import { useCashierWrites, useCatalogWrites, useOrderWrites } from "@/hooks/use-mutations";
import { cashiers } from "@/services/cashiers";
import { orders } from "@/services/orders";
import { pos } from "@/services/pos";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("@/services/pos", () => ({ pos: { createCategory: jest.fn(), changeStock: jest.fn() } }));
jest.mock("@/services/cashiers", () => ({ cashiers: { rename: jest.fn() } }));
jest.mock("@/services/orders", () => ({ orders: { refund: jest.fn() } }));

const keysOf = (spy: jest.SpyInstance) => spy.mock.calls.map(([filter]) => (filter as { queryKey: unknown[] }).queryKey[0]);

describe("aksi tulis (useMutation)", () => {
  beforeEach(() => jest.clearAllMocks());

  it("meneruskan argumen ke service, mengembalikan hasilnya, lalu memuat ulang query katalog", async () => {
    const { client, wrapper } = createQueryWrapper();
    const spy = jest.spyOn(client, "invalidateQueries");
    (pos.createCategory as jest.Mock).mockResolvedValue({ id: "c1", name: "Kopi" });
    const { result } = await renderHook(() => useCatalogWrites(), { wrapper });

    let created: unknown;
    await act(async () => { created = await result.current.createCategory("Kopi", "o1"); });

    expect(pos.createCategory).toHaveBeenCalledWith("Kopi", "o1");
    expect(created).toEqual({ id: "c1", name: "Kopi" });
    expect(keysOf(spy)).toEqual(expect.arrayContaining(["pos", "products", "low-stock"]));
  });

  it("galat service dilempar ke pemanggil dan tidak memuat ulang apa pun", async () => {
    const { client, wrapper } = createQueryWrapper();
    const spy = jest.spyOn(client, "invalidateQueries");
    (pos.changeStock as jest.Mock).mockRejectedValue(new Error("Stok tidak cukup"));
    const { result } = await renderHook(() => useCatalogWrites(), { wrapper });

    await act(async () => {
      await expect(result.current.changeStock("p1", { type: "IN", quantity: 1 } as never)).rejects.toThrow("Stok tidak cukup");
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("aksi kasir memuat ulang daftar kasir", async () => {
    const { client, wrapper } = createQueryWrapper();
    const spy = jest.spyOn(client, "invalidateQueries");
    (cashiers.rename as jest.Mock).mockResolvedValue({ id: "k1", name: "Budi" });
    const { result } = await renderHook(() => useCashierWrites(), { wrapper });
    await act(async () => { await result.current.rename("k1", "Budi"); });
    expect(keysOf(spy)).toEqual(expect.arrayContaining(["cashiers"]));
  });

  it("refund memuat ulang order, transaksi, laporan, dan stok", async () => {
    const { client, wrapper } = createQueryWrapper();
    const spy = jest.spyOn(client, "invalidateQueries");
    (orders.refund as jest.Mock).mockResolvedValue({ id: "ord1" });
    const { result } = await renderHook(() => useOrderWrites(), { wrapper });
    await act(async () => { await result.current.refund("ord1", "salah input"); });
    expect(orders.refund).toHaveBeenCalledWith("ord1", "salah input");
    expect(keysOf(spy)).toEqual(expect.arrayContaining(["orders", "payments", "reports", "low-stock", "kasir-orders"]));
  });
});
