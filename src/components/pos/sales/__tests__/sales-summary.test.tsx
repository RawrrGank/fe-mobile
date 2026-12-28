import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { reports } from "@/services/reports";
import { SalesSummary } from "../sales-summary";

jest.mock("@/services/reports", () => ({ reports: { sales: jest.fn(), cashiers: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const sales = reports.sales as jest.Mock;
const cashiers = reports.cashiers as jest.Mock;
const range = { dateFrom: "2026-12-17", dateTo: "2026-12-23" };

const full = {
  outlet: null, grossSales: 320000, discount: 20000, refundTotal: 10000, netSales: 290000, transactionCount: 8,
  cashTotal: 190000, qrisTotal: 100000, grossProfit: 80000,
  byOutlet: [
    { outlet: { id: "o1", name: "Cabang Kecil" }, netSales: 90000, transactionCount: 3 },
    { outlet: { id: "o2", name: "Cabang Besar" }, netSales: 200000, transactionCount: 5 },
  ],
  topProducts: [1, 2, 3, 4, 5].map((n) => ({ productId: `p${n}`, name: `Produk ${n}`, quantity: 10 - n, total: n * 1000 })),
};
const perCashier = [
  { outlet: { id: "o1", name: "Cabang Kecil" }, cashierId: "k1", cashierName: "Sari", netSales: 50000, transactionCount: 2, cashTotal: 40000 },
  { outlet: { id: "o2", name: "Cabang Besar" }, cashierId: null, netSales: 90000, transactionCount: 4, cashTotal: 150000 },
];

const setup = async (props: Partial<Parameters<typeof SalesSummary>[0]> = {}) => {
  const onOpenOrders = jest.fn();
  const onPickOutlet = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <SalesSummary range={range} outletId={null} onOpenOrders={onOpenOrders} onPickOutlet={onPickOutlet}
        attention={<Text>SLOT-PERHATIAN</Text>} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onOpenOrders, onPickOutlet };
};

describe("SalesSummary: diskon per kasir", () => {
  beforeEach(() => { sales.mockReset().mockResolvedValue(full); });

  it("mengurutkan diskon terbesar dan menyembunyikan bagian bila backend belum mengirimnya", async () => {
    cashiers.mockReset().mockResolvedValue([
      { ...perCashier[0], discountTotal: 15000, discountCount: 2 }, { ...perCashier[1], discountTotal: 0, discountCount: 0 },
    ]);
    await setup();
    expect(await screen.findByText("Diskon per kasir")).toBeTruthy();
    expect(screen.getByText(/2 dari 2 transaksi diberi diskon/)).toBeTruthy();
    expect(screen.queryByText(/0 dari 4/)).toBeNull();
  });

  it("tanpa data dari backend bagian tidak tampil", async () => {
    cashiers.mockReset().mockResolvedValue(perCashier);
    await setup();
    await screen.findByText("Tunai per kasir");
    expect(screen.queryByText("Diskon per kasir")).toBeNull();
  });
});

describe("SalesSummary", () => {
  beforeEach(() => {
    sales.mockReset().mockResolvedValue(full);
    cashiers.mockReset().mockResolvedValue(perCashier);
  });

  it("menampilkan indikator muat lalu kartu ringkasan", async () => {
    await setup();
    expect(await screen.findByText("Penjualan bersih · Semua outlet")).toBeTruthy();
    expect(screen.getByText(/^Rp\s?290\.000$/)).toBeTruthy();
    expect(screen.getByText("8 transaksi lunas")).toBeTruthy();
    expect(screen.getByText("Tunai")).toBeTruthy();
    expect(screen.getByText("QRIS (POS)")).toBeTruthy();
    expect(sales).toHaveBeenCalledWith(range.dateFrom, range.dateTo, null);
  });

  it("error menampilkan pesan dan bisa dicoba lagi", async () => {
    sales.mockRejectedValueOnce(new Error("Laporan error"));
    await setup();
    expect(await screen.findByText("Laporan error")).toBeTruthy();
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByText("8 transaksi lunas")).toBeTruthy();
  });

  it("tanpa penjualan menampilkan state kosong tetap dengan kartu dan slot perhatian", async () => {
    sales.mockResolvedValue({ ...full, transactionCount: 0, netSales: 0, byOutlet: [], topProducts: [] });
    cashiers.mockResolvedValue([]);
    await setup();
    expect(await screen.findByText("Belum ada penjualan di periode ini")).toBeTruthy();
    expect(screen.getByText("SLOT-PERHATIAN")).toBeTruthy();
    expect(screen.queryByText("Tunai per kasir")).toBeNull();
  });

  it("rincian dilipat dan terbuka lewat tombol Rincian", async () => {
    await setup();
    await screen.findByText("8 transaksi lunas");
    expect(screen.queryByText("Penjualan kotor")).toBeNull();
    await fireEvent.press(screen.getByTestId("btn-report-details"));
    expect(screen.getByText("Penjualan kotor")).toBeTruthy();
    expect(screen.getByText("Estimasi laba kotor")).toBeTruthy();
    expect(screen.getByText(/Laba kotor hanya dari produk yang harga modalnya diisi/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-report-details"));
    expect(screen.queryByText("Penjualan kotor")).toBeNull();
  });

  it("refund yang sudah di luar angka kotor (backend) tidak ditulis sebagai pengurang (S9)", async () => {
    sales.mockResolvedValue({ ...full, netSales: 300000 });
    await setup();
    expect(await screen.findByText(/^Kotor Rp\s?320\.000 − diskon Rp\s?20\.000 = bersih Rp\s?300\.000$/)).toBeTruthy();
    expect(screen.queryByText("Refund tampil di baris pemilik.")).toBeNull();
    expect(screen.getByText(/^Refund Rp\s?10\.000 \(sudah tidak termasuk\)$/)).toBeTruthy();
  });

  it("refund tetap terlihat walau tidak ada penjualan lunas", async () => {
    sales.mockResolvedValue({ ...full, grossSales: 0, discount: 0, netSales: 0, transactionCount: 0 });
    cashiers.mockResolvedValue([]);
    await setup();
    expect(await screen.findByText("Belum ada penjualan di periode ini")).toBeTruthy();
    expect(screen.getByText(/sudah tidak termasuk/)).toBeTruthy();
  });

  it("refund yang dikurangkan (PRD) ikut di rincian sehingga tetap menjumlah", async () => {
    await setup();
    expect(await screen.findByText(/− refund Rp\s?10\.000 = bersih Rp\s?290\.000$/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-report-details"));
    expect(screen.getByText("Refund")).toBeTruthy();
  });

  it("tanpa laba kotor rincian menyarankan mengisi harga modal", async () => {
    sales.mockResolvedValue({ ...full, grossProfit: null });
    await setup();
    await fireEvent.press(await screen.findByTestId("btn-report-details"));
    expect(screen.queryByText("Estimasi laba kotor")).toBeNull();
    expect(screen.getByText(/Isi harga modal produk/)).toBeTruthy();
  });

  it("tunai per kasir diurutkan dari terbesar, pemilik berlabel Pemilik, dan memfilter transaksi", async () => {
    const { onOpenOrders } = await setup();
    await screen.findByText("Tunai per kasir");
    const labels = screen.getAllByRole("button").map((n) => n.props.accessibilityLabel).filter((l: string | undefined) => l?.includes("· bersih"));
    expect(labels[0]).toMatch(/^Pemilik,/);
    expect(labels[1]).toMatch(/^Sari,/);
    await fireEvent.press(screen.getByText("Sari"));
    expect(onOpenOrders).toHaveBeenCalledWith({ cashierId: "k1", cashierName: "Sari" });
    await fireEvent.press(screen.getByText("Pemilik"));
    expect(onOpenOrders).toHaveBeenLastCalledWith({});
  });

  it("per outlet diurutkan dari penjualan terbesar dan memilih outlet", async () => {
    const { onPickOutlet } = await setup();
    await screen.findByText("Per outlet");
    const names = screen.getAllByRole("button").map((n) => n.props.accessibilityLabel).filter((l: string | undefined) => l?.includes("transaksi lunas"));
    expect(names[0]).toMatch(/^Cabang Besar/);
    await fireEvent.press(screen.getByText("Cabang Kecil"));
    expect(onPickOutlet).toHaveBeenCalledWith("o1");
  });

  it("saat satu outlet dipilih: bagian Per outlet hilang dan nama outlet dipakai", async () => {
    sales.mockResolvedValue({ ...full, outlet: { id: "o1", name: "Cabang Kecil" }, byOutlet: null });
    await setup({ outletId: "o1" });
    expect(await screen.findByText("Penjualan bersih · Cabang Kecil")).toBeTruthy();
    expect(screen.queryByText("Per outlet")).toBeNull();
    expect(sales).toHaveBeenCalledWith(range.dateFrom, range.dateTo, "o1");
  });

  it("produk terlaris: 3 teratas lalu Lihat 5 dan Tampilkan 3", async () => {
    await setup();
    await screen.findByText("Produk terlaris");
    expect(screen.getByText(/Produk 3/)).toBeTruthy();
    expect(screen.queryByText(/Produk 4/)).toBeNull();
    await fireEvent.press(screen.getByText("Lihat 5"));
    expect(screen.getByText(/Produk 5/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Tampilkan 3"));
    expect(screen.queryByText(/Produk 4/)).toBeNull();
  });

  it("produk terlaris kosong menampilkan pesan", async () => {
    sales.mockResolvedValue({ ...full, topProducts: [] });
    await setup();
    expect(await screen.findByText("Belum ada produk terjual.")).toBeTruthy();
  });

  it("mode lebar menampilkan slot perhatian dan produk di kolom kanan", async () => {
    await setup({ wide: true });
    expect(await screen.findByText("SLOT-PERHATIAN")).toBeTruthy();
    expect(screen.getByText("Produk terlaris")).toBeTruthy();
    expect(screen.getByText("Tunai per kasir")).toBeTruthy();
  });

  it("nilai kosong dari API tampil sebagai strip, bukan NaN", async () => {
    sales.mockResolvedValue({ ...full, netSales: undefined, cashTotal: undefined, qrisTotal: undefined, grossProfit: null });
    await setup();
    await screen.findByText("Penjualan bersih · Semua outlet");
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/NaN/)).toBeNull();
  });
});
