import { router } from "expo-router";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cashiers } from "@/services/cashiers";
import { orders } from "@/services/orders";
import { pos } from "@/services/pos";
import { reports } from "@/services/reports";
import { useOutletStore } from "@/store/outlet-store";
import { PosHomeContent } from "../pos-home";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => {
  const { useEffect } = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock("@/services/reports", () => ({ reports: { sales: jest.fn() } }));
jest.mock("@/services/orders", () => ({ orders: { list: jest.fn() } }));
jest.mock("@/services/cashiers", () => ({ cashiers: { list: jest.fn() } }));
jest.mock("@/services/pos", () => ({ pos: { lowStock: jest.fn(), categories: jest.fn(), products: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const m = {
  sales: reports.sales as jest.Mock,
  orders: orders.list as jest.Mock,
  cashiers: cashiers.list as jest.Mock,
  low: pos.lowStock as jest.Mock,
  categories: pos.categories as jest.Mock,
  products: pos.products as jest.Mock,
};
const push = router.push as jest.Mock;

const healthy = () => {
  m.sales.mockResolvedValue({ netSales: 250000, transactionCount: 4 });
  m.orders.mockResolvedValue({ data: [{ createdAt: "2026-12-23T05:30:00Z" }], meta: {} });
  m.low.mockResolvedValue([]);
  m.cashiers.mockResolvedValue([]);
  m.categories.mockResolvedValue([{ id: "c" }]);
  m.products.mockResolvedValue({ data: [], meta: { total: 9 } });
};

const setup = async (props: { busy?: boolean } = {}) => {
  const onDeactivate = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <PosHomeContent onDeactivate={onDeactivate} busy={props.busy ?? false} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onDeactivate };
};

describe("PosHomeContent", () => {
  beforeEach(() => {
    Object.values(m).forEach((mock) => mock.mockReset());
    push.mockClear();
    useOutletStore.setState({ selectedOutletId: null });
    healthy();
  });

  it("menampilkan penjualan hari ini, jumlah transaksi, dan jam transaksi terakhir", async () => {
    await setup();
    expect(await screen.findByText(/Rp\s?250\.000/)).toBeTruthy();
    expect(screen.getByText(/4 transaksi · terakhir 12\.30 WIB|4 transaksi · terakhir 12:30 WIB/)).toBeTruthy();
    expect(screen.getByText("Penjualan POS hari ini · semua outlet")).toBeTruthy();
  });

  it("tanpa transaksi menampilkan Belum ada transaksi", async () => {
    m.sales.mockResolvedValue({ netSales: 0, transactionCount: 0 });
    await setup();
    expect(await screen.findByText("Belum ada transaksi")).toBeTruthy();
  });

  it("laporan gagal dimuat hanya menyembunyikan bagian penjualan", async () => {
    m.sales.mockRejectedValue(new Error("x"));
    await setup();
    expect(await screen.findByText("Belum bisa dimuat")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("Buka Mode Kasir")).toBeTruthy();
    expect(screen.getByText("Produk & Stok")).toBeTruthy();
  });

  it("Buka Mode Kasir menuju /kasir", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("menu-kasir"));
    expect(push).toHaveBeenCalledWith("/kasir");
  });

  it("menu Kelola menuju layar masing-masing", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("menu-products"));
    await fireEvent.press(screen.getByText("Kategori"));
    await fireEvent.press(screen.getByTestId("menu-cashiers"));
    await fireEvent.press(screen.getByTestId("menu-sales"));
    expect(push.mock.calls.map(([href]) => href)).toEqual(["/pos/products", "/pos/categories", "/pos/cashiers", "/reports?tab=sales"]);
  });

  it("Nonaktifkan Kasir memanggil onDeactivate dan tidak aktif saat busy", async () => {
    const { onDeactivate } = await setup();
    await fireEvent.press(screen.getByTestId("btn-pos-deactivate"));
    expect(onDeactivate).toHaveBeenCalledTimes(1);
  });

  it("saat busy tombol Nonaktifkan tidak memanggil onDeactivate", async () => {
    const { onDeactivate } = await setup({ busy: true });
    await fireEvent.press(screen.getByTestId("btn-pos-deactivate"));
    expect(onDeactivate).not.toHaveBeenCalled();
  });

  it("katalog aman dan tidak ada masalah: Semua aman", async () => {
    await setup();
    expect(await screen.findByText(/Semua aman/)).toBeTruthy();
    expect(screen.getByText(/Perlu perhatian/)).toBeTruthy();
    expect(screen.queryByText("MULAI JUALAN")).toBeNull();
  });

  it("stok gagal dimuat: menampilkan pesan gagal, bukan Semua aman, dan Coba lagi memuat ulang", async () => {
    m.low.mockRejectedValueOnce(new Error("x"));
    await setup();
    await fireEvent.press(await screen.findByTestId("attention-failed"));
    expect(await screen.findByText(/Semua aman/)).toBeTruthy();
    expect(screen.queryByText("Stok gagal dimuat")).toBeNull();
    expect(m.low).toHaveBeenCalledTimes(2);
  });

  it("selama stok dimuat belum menyatakan aman", async () => {
    m.low.mockReturnValue(new Promise(() => undefined));
    await setup();
    expect(await screen.findByText("Memuat stok dan akun kasir…")).toBeTruthy();
    expect(screen.queryByText(/Semua aman/)).toBeNull();
  });

  it("stok habis dan menipis muncul di Perlu perhatian; tombol + Stok membuka form stok", async () => {
    m.low.mockResolvedValue([
      { productId: "a", name: "Gula", stockCurrent: 0, outlet: { id: "o1", name: "Kota" } },
      { productId: "b", name: "Susu", stockCurrent: 2, minStockThreshold: 5, outlet: { id: "o1", name: "Kota" } },
    ]);
    await setup();
    expect(await screen.findByText("Kota · Stok habis")).toBeTruthy();
    expect(screen.getByText("Kota · Sisa 2 · batas 5")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("+ Stok Susu"));
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/products/[id]", params: { id: "b", outletId: "o1", stock: "in" } });
    await fireEvent.press(screen.getByLabelText("Gula, Kota · Stok habis"));
    expect(push).toHaveBeenLastCalledWith({ pathname: "/pos/products/[id]", params: { id: "a", outletId: "o1" } });
  });

  it("kasir aktif yang belum pernah login masuk daftar perhatian", async () => {
    m.cashiers.mockResolvedValue([
      { id: "k1", name: "Sari", active: true, lastLoginAt: null, outlet: { id: "o1", name: "Kota" } },
      { id: "k2", name: "Budi", active: false, lastLoginAt: null },
      { id: "k3", name: "Tia", active: true, lastLoginAt: "2026-12-01T00:00:00Z" },
    ]);
    await setup();
    expect(await screen.findByText("Belum pernah login · Kota")).toBeTruthy();
    expect(screen.queryByText("Budi")).toBeNull();
    expect(screen.queryByText("Tia")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Lihat Sari"));
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/cashiers/[id]", params: { id: "k1" } });
  });

  it("lebih dari 3 item menampilkan 3 teratas dan tautan Lihat semua", async () => {
    m.low.mockResolvedValue(["a", "b", "c", "d"].map((id) => ({ productId: id, name: `Produk ${id}`, stockCurrent: 1 })));
    await setup();
    expect(await screen.findByText("Produk c")).toBeTruthy();
    expect(screen.queryByText("Produk d")).toBeNull();
    await fireEvent.press(screen.getByText("Lihat semua"));
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: "all" } });
  });

  it("memilih outlet membatasi lowScope dan meneruskan outletId ke service", async () => {
    useOutletStore.setState({ selectedOutletId: "o7" });
    m.low.mockResolvedValue(["a", "b", "c", "d"].map((id) => ({ productId: id, name: `Produk ${id}`, stockCurrent: 1 })));
    await setup();
    await fireEvent.press(await screen.findByText("Lihat semua"));
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: undefined } });
    expect(m.low).toHaveBeenCalledWith("o7");
    expect(m.categories).toHaveBeenCalledWith("o7");
  });

  it("katalog kosong menampilkan panduan Mulai Jualan dengan status centang", async () => {
    m.categories.mockResolvedValue([]);
    m.products.mockResolvedValue({ data: [], meta: { total: 0 } });
    await setup();
    expect(await screen.findByText("MULAI JUALAN")).toBeTruthy();
    expect(screen.getByText("Misalnya Kopi, Makanan")).toBeTruthy();
    expect(screen.getByText("Lewati jika berjualan sendiri")).toBeTruthy();
    expect(screen.queryByText(/Perlu perhatian/)).toBeNull();
    // Pembaca layar mendapat label + keterangan sebagai satu kalimat.
    expect(screen.getByRole("button", { name: "Buat kategori. Misalnya Kopi, Makanan" })).toBeTruthy();
    await fireEvent.press(screen.getByText("Buat kategori"));
    expect(push).toHaveBeenCalledWith("/pos/categories");
    await fireEvent.press(screen.getByText("Tambah produk pertama"));
    expect(push).toHaveBeenLastCalledWith("/pos/products/form");
  });

  it("panduan: kategori sudah ada tetapi produk belum, kategori tercentang", async () => {
    m.categories.mockResolvedValue([{ id: "1" }, { id: "2" }]);
    m.products.mockResolvedValue({ data: [], meta: { total: 0 } });
    await setup();
    expect(await screen.findByText("2 kategori")).toBeTruthy();
    const states = screen.getAllByRole("button").map((node) => node.props.accessibilityState?.checked).filter((checked) => checked !== undefined);
    expect(states).toEqual([true, false, false]);
  });
});
