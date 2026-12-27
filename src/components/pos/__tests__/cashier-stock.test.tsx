import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pos, type Product } from "@/services/pos";
import { CashierStock } from "../cashier-stock";

jest.mock("expo-router", () => {
  const { useEffect } = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useIsFocused: () => true,
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock("@/services/pos", () => ({
  ...jest.requireActual("@/services/pos"),
  pos: { products: jest.fn(), lowStock: jest.fn(), product: jest.fn(), stockHistory: jest.fn(), changeStock: jest.fn() },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const mocked = pos as unknown as Record<"products" | "lowStock" | "product" | "stockHistory" | "changeStock", jest.Mock>;
const outlet = { id: "o1", name: "Outlet Kota", code: "OTL-1" };
const product = (over: Partial<Product>) => ({ id: "p1", name: "Kopi Susu", unit: "gelas", stockCurrent: 7, unlimitedStock: false, active: true, ...over }) as Product;
const page = <T,>(data: T[]) => ({ data, meta: { page: 1, size: 20, total: data.length, totalPages: 1 } });

const setup = async (props: { productId?: string } = {}) => {
  const onBack = jest.fn();
  const onProduct = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CashierStock outlet={outlet} onBack={onBack} onProduct={onProduct} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onBack, onProduct };
};

describe("CashierStock daftar", () => {
  beforeEach(() => {
    Object.values(mocked).forEach((m) => m.mockReset());
    mocked.stockHistory.mockResolvedValue(page([]));
  });

  it("menampilkan nama outlet dan produk dengan stok, tanpa stok, dan status nonaktif", async () => {
    mocked.products.mockResolvedValue(page([
      product({}),
      product({ id: "p2", name: "Air Mineral", unlimitedStock: true }),
      product({ id: "p3", name: "Teh", active: false, stockCurrent: 0 }),
    ]));
    await setup();
    expect(await screen.findByText("Kopi Susu")).toBeTruthy();
    expect(screen.getByText("Outlet Kota")).toBeTruthy();
    expect(screen.getByText("Stok 7 gelas")).toBeTruthy();
    expect(screen.getByText("Tanpa stok")).toBeTruthy();
    expect(screen.getByText("Stok 0 gelas · Nonaktif")).toBeTruthy();
    // S27: hanya produk yang stoknya 0 yang bertanda.
    expect(screen.getAllByText("Habis")).toHaveLength(1);
  });

  it("indikator tarik-untuk-memuat-ulang tampil sampai pemuatan selesai", async () => {
    mocked.products.mockResolvedValue(page([product({})]));
    await setup();
    await screen.findByText("Kopi Susu");

    let finish!: () => void;
    mocked.products.mockReturnValue(new Promise((resolve) => { finish = () => resolve(page([product({})])); }));
    const list = () => screen.getByTestId("cashier-stock-list");
    await act(async () => { list().props.refreshControl.props.onRefresh(); });
    expect(list().props.refreshControl.props.refreshing).toBe(true);

    await act(async () => { finish(); });
    await waitFor(() => expect(list().props.refreshControl.props.refreshing).toBe(false));
  });

  it("mengetuk produk memanggil onProduct dengan id", async () => {
    mocked.products.mockResolvedValue(page([product({})]));
    const { onProduct } = await setup();
    await fireEvent.press(await screen.findByText("Kopi Susu"));
    expect(onProduct).toHaveBeenCalledWith("p1");
  });

  it("daftar kosong menampilkan Produk tidak ditemukan", async () => {
    mocked.products.mockResolvedValue(page([]));
    await setup();
    expect(await screen.findByText("Produk tidak ditemukan")).toBeTruthy();
  });

  it("error memuat menampilkan pesan dan tidak menampilkan state kosong", async () => {
    mocked.products.mockRejectedValue(new Error("Gagal koneksi"));
    await setup();
    expect(await screen.findByText("Gagal koneksi")).toBeTruthy();
    expect(screen.queryByText("Produk tidak ditemukan")).toBeNull();
  });

  it("pencarian di-debounce lalu dikirim ke service", async () => {
    mocked.products.mockResolvedValue(page([product({})]));
    await setup();
    await screen.findByText("Kopi Susu");
    await fireEvent.changeText(screen.getByLabelText("Cari produk"), " kopi ");
    expect(mocked.products).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mocked.products).toHaveBeenLastCalledWith({ page: 1, search: "kopi", productType: "SINGLE" }));
  });

  it("tab Stok menipis memuat dan menampilkan Habis atau Sisa", async () => {
    mocked.products.mockResolvedValue(page([]));
    mocked.lowStock.mockResolvedValue([
      { productId: "a", name: "Gula", stockCurrent: 0 },
      { productId: "b", name: "Susu", stockCurrent: 2 },
    ]);
    const { onProduct } = await setup();
    await fireEvent.press(screen.getByText("Stok menipis"));
    expect(await screen.findByText("Habis")).toBeTruthy();
    expect(screen.getByText("Sisa 2")).toBeTruthy();
    await fireEvent.press(screen.getByText("Susu"));
    expect(onProduct).toHaveBeenCalledWith("b");
  });

  it("tab Stok menipis kosong dan error", async () => {
    mocked.products.mockResolvedValue(page([]));
    mocked.lowStock.mockResolvedValueOnce([]);
    await setup();
    await fireEvent.press(screen.getByText("Stok menipis"));
    expect(await screen.findByText("Tidak ada stok menipis")).toBeTruthy();
  });

  it("tab Stok menipis menampilkan error dengan tombol coba lagi", async () => {
    mocked.products.mockResolvedValue(page([]));
    mocked.lowStock.mockRejectedValueOnce(new Error("Stok gagal"));
    await setup();
    await fireEvent.press(screen.getByText("Stok menipis"));
    expect(await screen.findByText("Stok gagal")).toBeTruthy();
    mocked.lowStock.mockResolvedValue([]);
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByText("Tidak ada stok menipis")).toBeTruthy();
  });
});

describe("CashierStock detail produk", () => {
  beforeEach(() => {
    Object.values(mocked).forEach((m) => m.mockReset());
    mocked.stockHistory.mockResolvedValue(page([]));
  });

  it("menampilkan nama, stok, dan riwayat stok", async () => {
    mocked.product.mockResolvedValue(product({}));
    await setup({ productId: "p1" });
    expect(await screen.findByText("Kopi Susu")).toBeTruthy();
    expect(screen.getByText("Stok 7 gelas")).toBeTruthy();
    expect(screen.getByText("Riwayat stok")).toBeTruthy();
    expect(await screen.findByText("Belum ada pergerakan stok.")).toBeTruthy();
    expect(mocked.product).toHaveBeenCalledWith("p1");
  });

  it("produk tanpa stok tidak punya tombol Stok masuk", async () => {
    mocked.product.mockResolvedValue(product({ unlimitedStock: true }));
    await setup({ productId: "p1" });
    expect(await screen.findByText("Tanpa stok")).toBeTruthy();
    expect(screen.queryByText("Stok masuk")).toBeNull();
  });

  it("error memuat produk bisa dicoba lagi", async () => {
    mocked.product.mockRejectedValueOnce(new Error("Produk hilang"));
    await setup({ productId: "p1" });
    expect(await screen.findByText("Produk hilang")).toBeTruthy();
    mocked.product.mockResolvedValue(product({}));
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByText("Kopi Susu")).toBeTruthy();
  });

  it("Stok masuk menyimpan, memperbarui stok yang tampil, dan memuat ulang riwayat", async () => {
    mocked.product.mockResolvedValue(product({}));
    mocked.changeStock.mockResolvedValue(product({ stockCurrent: 12 }));
    await setup({ productId: "p1" });
    await fireEvent.press(await screen.findByText("Stok masuk"));
    await fireEvent.changeText(screen.getByLabelText("Jumlah masuk"), "5");
    const callsBefore = mocked.stockHistory.mock.calls.length;
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(mocked.changeStock).toHaveBeenCalledWith("p1", { type: "IN", quantity: 5, note: undefined });
    expect(await screen.findByText("Stok 12 gelas")).toBeTruthy();
    await waitFor(() => expect(mocked.stockHistory.mock.calls.length).toBeGreaterThan(callsBefore));
  });
});
