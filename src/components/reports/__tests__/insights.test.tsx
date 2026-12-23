import { router } from "expo-router";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pos, type LowStock } from "@/services/pos";
import { AttentionRows, InsightList, LowStockSection, SectionTitle, SourceBar, TextLink, openLowStock, stockInsight } from "../insights";

jest.mock("@/services/pos", () => ({ pos: { lowStock: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
const lowStock = pos.lowStock as jest.Mock;
const push = router.push as jest.Mock;
const item = (id: string, stockCurrent: number, outlet = "Kota"): LowStock => ({ productId: id, name: `Produk ${id}`, stockCurrent, outlet: { id: `o-${outlet}`, name: outlet, code: "OTL" } });

beforeEach(() => push.mockClear());

describe("stockInsight", () => {
  it("tanpa data mengembalikan null", () => {
    expect(stockInsight([], false, null)).toBeNull();
  });

  it("prioritas produk habis dengan nada danger dan maksimal dua nama", () => {
    const result = stockInsight([item("a", 0), item("b", 0), item("c", 0), item("d", 3)], false, null)!;
    expect(result).toMatchObject({ key: "stock", tone: "danger", title: "3 produk habis", detail: "Produk a, Produk b, +1 lainnya" });
  });

  it("tanpa yang habis memakai peringatan hampir habis", () => {
    const result = stockInsight([item("a", 2), item("b", 1)], false, null)!;
    expect(result).toMatchObject({ tone: "warning", title: "2 produk hampir habis", detail: "Produk a, Produk b" });
  });

  it("menyertakan nama outlet jika showOutlet", () => {
    expect(stockInsight([item("a", 0)], true, null)!.detail).toBe("Produk a (Kota)");
  });

  it("onPress membuka stok menipis, lingkup outlet menyesuaikan", () => {
    stockInsight([item("a", 0)], false, null)!.onPress();
    expect(push).toHaveBeenLastCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: "all" } });
    openLowStock("o1");
    expect(push).toHaveBeenLastCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: undefined } });
  });
});

describe("InsightList", () => {
  it("menampilkan judul dan detail serta memanggil onPress", async () => {
    const onPress = jest.fn();
    await wrap(<InsightList items={[{ key: "x", icon: "alert", title: "Judul", detail: "Rincian", onPress }]} />);
    expect(screen.getByText("Judul")).toBeTruthy();
    expect(screen.getByText("Rincian")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("insight-x"));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByLabelText("Judul. Rincian")).toBeTruthy();
  });
});

describe("AttentionRows", () => {
  it("menampilkan lima baris, Habis atau Sisa, dan tautan Lihat N produk", async () => {
    const low = [item("a", 0), item("b", 4), item("c", 1), item("d", 1), item("e", 1), item("f", 1)];
    await wrap(<AttentionRows low={low} showOutlet outletId={null} />);
    expect(screen.getByText("Kota · Habis")).toBeTruthy();
    expect(screen.getByText("Kota · Sisa 4")).toBeTruthy();
    expect(screen.queryByText("Produk f")).toBeNull();
    await fireEvent.press(screen.getByTestId("link-low-stock"));
    expect(screen.getByText("Lihat 6 produk")).toBeTruthy();
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: "all" } });
  });

  it("5 atau kurang memakai tautan Tambah stok dan tanpa outlet bila showOutlet salah", async () => {
    await wrap(<AttentionRows low={[item("a", 2)]} showOutlet={false} outletId="o1" />);
    expect(screen.getByText("Tambah stok")).toBeTruthy();
    expect(screen.getByText("Sisa 2")).toBeTruthy();
    await fireEvent.press(screen.getByText("Tambah stok"));
    expect(push).toHaveBeenCalledWith({ pathname: "/pos/products", params: { filter: "low", lowScope: undefined } });
  });
});

describe("LowStockSection", () => {
  beforeEach(() => lowStock.mockReset());

  it("tidak merender apa pun saat semua aman", async () => {
    lowStock.mockResolvedValue([]);
    await wrap(<LowStockSection outletId={null} />);
    await Promise.resolve();
    expect(screen.queryByText("Perlu perhatian")).toBeNull();
  });

  it("menampilkan judul dan baris saat ada stok menipis serta meneruskan outletId", async () => {
    lowStock.mockResolvedValue([item("a", 0)]);
    await wrap(<LowStockSection outletId="o1" band />);
    expect(await screen.findByText("Perlu perhatian")).toBeTruthy();
    expect(screen.getByText("Produk a")).toBeTruthy();
    expect(lowStock).toHaveBeenCalledWith("o1");
  });

  it("error menampilkan pesan dan Coba lagi", async () => {
    lowStock.mockRejectedValueOnce(new Error("Putus"));
    await wrap(<LowStockSection outletId={null} />);
    expect(await screen.findByText("Stok gagal dimuat: Putus")).toBeTruthy();
    lowStock.mockResolvedValue([item("a", 1)]);
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByText("Produk a")).toBeTruthy();
  });
});

describe("SourceBar", () => {
  it("total nol menampilkan pesan kosong", async () => {
    await wrap(<SourceBar data={{ staticQris: { total: 0, count: 0 }, receivePayment: { total: 0, count: 0 }, pos: { total: 0, count: 0 } }} />);
    expect(screen.getByText("Belum ada uang masuk dari sumber mana pun.")).toBeTruthy();
  });

  it("menampilkan persentase per sumber dan menyembunyikan sumber tanpa uang", async () => {
    await wrap(<SourceBar data={{ staticQris: { total: 0, count: 0 }, receivePayment: { total: 75000, count: 3 }, pos: { total: 25000, count: 1 } }} />);
    expect(screen.getByText("75% · 3 trx")).toBeTruthy();
    expect(screen.getByText("25% · 1 trx")).toBeTruthy();
    expect(screen.getByText("Terima Pembayaran")).toBeTruthy();
    expect(screen.getByText("POS")).toBeTruthy();
    expect(screen.queryByText("QRIS Statis")).toBeNull();
    expect(screen.getByLabelText(/^Terima Pembayaran, Rp\s?75\.000, 75%, 3 transaksi$/)).toBeTruthy();
  });
});

describe("SectionTitle dan TextLink", () => {
  it("SectionTitle berperan header dan menampilkan elemen kanan", async () => {
    await wrap(<SectionTitle right={<TextLink label="Lihat" onPress={() => undefined} />}>Sorotan</SectionTitle>);
    expect(screen.getByRole("header")).toBeTruthy();
    expect(screen.getByText("Lihat")).toBeTruthy();
  });

  it("TextLink memanggil onPress", async () => {
    const onPress = jest.fn();
    await wrap(<TextLink label="Buka" onPress={onPress} testID="tl" />);
    await fireEvent.press(screen.getByTestId("tl"));
    expect(onPress).toHaveBeenCalled();
  });
});
