import { Dimensions } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { refreshPosStatus } from "@/store/pos-store";
import { ReportsScreen } from "../reports-screen";

let mockPosActive: boolean | undefined = true;
jest.mock("@/store/pos-store", () => ({
  usePos: (selector: (state: { active?: boolean }) => unknown) => selector({ active: mockPosActive }),
  refreshPosStatus: jest.fn(),
}));
jest.mock("@/hooks/use-outlet-filter", () => ({ useOutletFilter: jest.fn() }));
jest.mock("../summary-tab", () => {
  const { Text: T, Pressable: P } = require("react-native");
  return {
    SummaryTab: (props: { ranges: { range: { dateFrom: string; dateTo: string } }; outletId: string | null; posActive: boolean; wide: boolean; onOpenSales: () => void }) => (
      <P onPress={props.onOpenSales} testID="stub-summary">
        <T>{`SUMMARY ${props.ranges.range.dateFrom}..${props.ranges.range.dateTo} outlet=${props.outletId} pos=${props.posActive} wide=${props.wide}`}</T>
      </P>
    ),
  };
});
jest.mock("@/components/pos/sales/sales-summary", () => {
  const { Text: T, Pressable: P, View: V } = require("react-native");
  return {
    SalesSummary: (props: { range: { dateFrom: string }; onOpenOrders: (f: object) => void; onPickOutlet: (id: string) => void; attention: React.ReactNode }) => (
      <V testID="stub-sales">
        <T>{`SALES ${props.range.dateFrom}`}</T>
        <P onPress={() => props.onOpenOrders({ cashierId: "k1", cashierName: "Sari" })}><T>buka-kasir</T></P>
        <P onPress={() => props.onPickOutlet("o2")}><T>pilih-outlet</T></P>
        {props.attention}
      </V>
    ),
  };
});
jest.mock("@/components/pos/sales/sales-orders", () => {
  const { Text: T } = require("react-native");
  return {
    SalesOrders: (props: { filter: object; activeCount: number }) => <T testID="stub-orders">{`ORDERS ${JSON.stringify(props.filter)} n=${props.activeCount}`}</T>,
  };
});
jest.mock("@/components/pos/sales/filter-sheet", () => {
  const { Text: T, Pressable: P, View: V } = require("react-native");
  return {
    FilterSheet: (props: { visible: boolean; onApply: (f: object) => void }) => props.visible ? (
      <V><P onPress={() => props.onApply({ status: "PAID", method: "CASH" })}><T>terapkan-filter</T></P></V>
    ) : null,
  };
});
jest.mock("../recap-sheet", () => {
  const { Text: T } = require("react-native");
  return { RecapSheet: (props: { visible: boolean; outletName: string }) => (props.visible ? <T>{`RECAP ${props.outletName}`}</T> : null) };
});
jest.mock("../insights", () => {
  const { Text: T } = require("react-native");
  return { LowStockSection: () => <T>LOWSTOCK</T> };
});

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const outletFilter = useOutletFilter as jest.Mock;
const selectOutlet = jest.fn();

const setup = async (props: Partial<Parameters<typeof ReportsScreen>[0]> = {}) => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ReportsScreen {...props} />
    </SafeAreaProvider>,
  );
};

describe("ReportsScreen", () => {
  beforeEach(() => {
    mockPosActive = true;
    selectOutlet.mockReset();
    (refreshPosStatus as jest.Mock).mockReset().mockResolvedValue(true);
    outletFilter.mockReturnValue({ outletId: null, outletName: "Semua outlet", selectOutlet });
  });

  it("modul POS aktif: tiga tab dan tab Ringkasan dengan periode 7 hari", async () => {
    await setup();
    expect(screen.getByText("Laporan")).toBeTruthy();
    expect(screen.getByTestId("tab-report-income")).toBeTruthy();
    expect(screen.getByTestId("tab-report-sales")).toBeTruthy();
    expect(screen.getByTestId("tab-report-orders")).toBeTruthy();
    expect(screen.getByText(/SUMMARY .* outlet=null pos=true wide=false/)).toBeTruthy();
    expect(screen.getByText("7 hari terakhir")).toBeTruthy();
  });

  it("POS tidak aktif: hanya Ringkasan tanpa tab, walau initialTab sales", async () => {
    mockPosActive = false;
    await setup({ initialTab: "sales" });
    expect(screen.queryByTestId("tab-report-sales")).toBeNull();
    expect(screen.getByText(/SUMMARY .* pos=false/)).toBeTruthy();
  });

  it("status POS belum dimuat memicu refreshPosStatus", async () => {
    mockPosActive = undefined;
    await setup();
    expect(refreshPosStatus).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("tab-report-sales")).toBeNull();
  });

  it("gagal memuat status POS tidak membuat layar crash", async () => {
    mockPosActive = undefined;
    (refreshPosStatus as jest.Mock).mockRejectedValue(new Error("x"));
    await setup();
    expect(screen.getByText("Laporan")).toBeTruthy();
  });

  it("pindah ke tab Penjualan menampilkan ringkasan penjualan dan sorotan stok", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("tab-report-sales"));
    expect(screen.getByTestId("stub-sales")).toBeTruthy();
    expect(screen.getByText("LOWSTOCK")).toBeTruthy();
  });

  it("initialTab sales memakai periode Hari ini", async () => {
    await setup({ initialTab: "sales" });
    expect(screen.getByText("Hari ini")).toBeTruthy();
  });

  it("Ringkasan: onOpenSales berpindah ke tab Penjualan", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("stub-summary"));
    expect(screen.getByTestId("stub-sales")).toBeTruthy();
  });

  it("dari Penjualan, membuka transaksi kasir memasang filter dan pindah ke tab Transaksi", async () => {
    await setup({ initialTab: "sales" });
    await fireEvent.press(screen.getByText("buka-kasir"));
    expect(screen.getByTestId("stub-orders")).toBeTruthy();
    expect(screen.getByText(/ORDERS .*"cashierId":"k1".* n=1/)).toBeTruthy();
    expect(screen.getByLabelText("Hapus filter Sari")).toBeTruthy();
  });

  it("memilih outlet dari Penjualan menyetel outlet, mengosongkan filter, dan membuka Transaksi", async () => {
    await setup({ initialTab: "sales" });
    await fireEvent.press(screen.getByText("pilih-outlet"));
    expect(selectOutlet).toHaveBeenCalledWith("o2");
    expect(screen.getByTestId("stub-orders")).toBeTruthy();
    expect(screen.getByText("ORDERS {} n=0")).toBeTruthy();
  });

  it("tab Transaksi: tombol Filter, menerapkan filter menampilkan chip aktif, dan Reset", async () => {
    await setup({ initialTab: "orders" });
    expect(screen.getByTestId("btn-order-filter")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-order-filter"));
    await fireEvent.press(screen.getByText("terapkan-filter"));
    expect(screen.getByLabelText("Filter, 2 aktif")).toBeTruthy();
    expect(screen.getByLabelText("Hapus filter Lunas")).toBeTruthy();
    expect(screen.getByLabelText("Hapus filter Tunai")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Hapus filter Lunas"));
    expect(screen.queryByLabelText("Hapus filter Lunas")).toBeNull();
    await fireEvent.press(screen.getByTestId("btn-filter-reset"));
    expect(screen.queryByLabelText("Hapus filter Tunai")).toBeNull();
  });

  it("tombol Filter tidak ada di tab selain Transaksi", async () => {
    await setup();
    expect(screen.queryByTestId("btn-order-filter")).toBeNull();
  });

  it("chip periode membuka sheet dan memilih preset memperbarui label serta rentang", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("chip-period"));
    expect(screen.getByText("Periode")).toBeTruthy();
    await fireEvent.press(screen.getByText("30 hari terakhir"));
    expect(screen.queryByText("Periode")).toBeNull();
    expect(screen.getByLabelText("30 hari terakhir, ubah")).toBeTruthy();
  });

  it("tombol Rekap membuka sheet rekap dengan nama outlet", async () => {
    outletFilter.mockReturnValue({ outletId: "o1", outletName: "Cabang Kota", selectOutlet });
    await setup();
    await fireEvent.press(screen.getByTestId("btn-open-recap"));
    expect(screen.getByText("RECAP Cabang Kota")).toBeTruthy();
    expect(screen.getByText("Rekap")).toBeTruthy();
  });

  it("outlet terpilih diteruskan ke tab Ringkasan", async () => {
    outletFilter.mockReturnValue({ outletId: "o1", outletName: "Cabang Kota", selectOutlet });
    await setup();
    expect(screen.getByText(/outlet=o1/)).toBeTruthy();
  });

  it("layar lebar (iPad) memakai label Rekap bulanan dan awalan Periode:", async () => {
    Dimensions.set({ window: { width: 1024, height: 768, scale: 2, fontScale: 1 } });
    try {
      await setup();
      expect(screen.getByText("Rekap bulanan")).toBeTruthy();
      expect(screen.getByText("Periode:")).toBeTruthy();
      expect(screen.getByText(/wide=true/)).toBeTruthy();
    } finally {
      Dimensions.set({ window: { width: 750, height: 1334, scale: 2, fontScale: 2 } });
    }
  });
});
