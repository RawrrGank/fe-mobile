import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { ActiveChips, ControlRow, FilterButton, OutletChip, OutlineChip, SectionBand } from "../controls";

jest.mock("@/hooks/use-outlet-filter", () => ({ useOutletFilter: jest.fn() }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);
const filter = useOutletFilter as jest.Mock;
const base = { outletId: null, selectOutlet: jest.fn(), outlets: [{ id: "a", name: "Cabang A", status: "ACTIVE" }, { id: "b", name: "Cabang B", status: "INACTIVE" }], outletName: "Semua outlet", error: "", retry: jest.fn() };

describe("OutletChip", () => {
  beforeEach(() => {
    base.selectOutlet.mockReset();
    base.retry.mockReset();
    filter.mockReturnValue(base);
  });

  it("menampilkan nama outlet pada chip dan membuka dropdown pilihan", async () => {
    await wrap(<OutletChip />);
    expect(screen.getByText("Semua outlet")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("chip-outlet"));
    expect(screen.getByLabelText("Outlet")).toBeTruthy();
    expect(screen.getByText("Cabang A")).toBeTruthy();
    expect(screen.getByText("Cabang B (Nonaktif)")).toBeTruthy();
  });

  it("memilih outlet memanggil selectOutlet dan menutup sheet", async () => {
    await wrap(<OutletChip />);
    await fireEvent.press(screen.getByTestId("chip-outlet"));
    await fireEvent.press(screen.getByText("Cabang A"));
    expect(base.selectOutlet).toHaveBeenCalledWith("a");
    expect(screen.queryByText("Cabang A")).toBeNull();
  });

  it("Semua outlet mengosongkan pilihan", async () => {
    filter.mockReturnValue({ ...base, outletId: "a", outletName: "Cabang A" });
    await wrap(<OutletChip />);
    await fireEvent.press(screen.getByTestId("chip-outlet"));
    await fireEvent.press(screen.getByText("Semua outlet"));
    expect(base.selectOutlet).toHaveBeenCalledWith(null);
  });

  it("varian outline memakai label aksesibilitas dengan prefix", async () => {
    await wrap(<OutletChip outline prefix />);
    expect(screen.getByLabelText("Outlet: Semua outlet, ubah")).toBeTruthy();
  });

  it("error memuat outlet menampilkan pesan dan Coba lagi", async () => {
    filter.mockReturnValue({ ...base, outlets: undefined, error: "Outlet gagal" });
    await wrap(<OutletChip />);
    await fireEvent.press(screen.getByTestId("chip-outlet"));
    expect(screen.getByText("Outlet gagal")).toBeTruthy();
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(base.retry).toHaveBeenCalled();
  });

  it("saat outlet belum dimuat menampilkan indikator", async () => {
    filter.mockReturnValue({ ...base, outlets: undefined });
    await wrap(<OutletChip />);
    await fireEvent.press(screen.getByTestId("chip-outlet"));
    expect(screen.getByLabelText("Memuat outlet")).toBeTruthy();
  });
});

describe("OutlineChip", () => {
  it("menampilkan nilai dan memanggil onPress", async () => {
    const onPress = jest.fn();
    await wrap(<OutlineChip icon="calendar" prefix="Periode:" value="7 hari" onPress={onPress} testID="c" />);
    expect(screen.getByText("Periode:")).toBeTruthy();
    expect(screen.getByLabelText("Periode: 7 hari, ubah")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("c"));
    expect(onPress).toHaveBeenCalled();
  });

  it("tanpa prefix label aksesibilitas tidak diawali spasi", async () => {
    await wrap(<OutlineChip icon="calendar" value="Hari ini" onPress={() => undefined} />);
    expect(screen.getByLabelText("Hari ini, ubah")).toBeTruthy();
  });
});

describe("FilterButton", () => {
  it("tanpa filter aktif hanya menampilkan Filter", async () => {
    await wrap(<FilterButton count={0} onPress={() => undefined} />);
    expect(screen.getByText("Filter")).toBeTruthy();
    expect(screen.getByLabelText("Filter")).toBeTruthy();
  });

  it("dengan filter aktif menampilkan jumlah dan memanggil onPress", async () => {
    const onPress = jest.fn();
    await wrap(<FilterButton count={2} onPress={onPress} />);
    expect(screen.getByText("Filter · 2")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Filter, 2 aktif"));
    expect(onPress).toHaveBeenCalled();
  });
});

describe("ActiveChips", () => {
  it("tanpa chip tidak merender apa pun", async () => {
    await wrap(<ActiveChips chips={[]} onReset={() => undefined} />);
    expect(screen.queryByTestId("btn-filter-reset")).toBeNull();
  });

  it("menghapus satu chip dan mereset semuanya", async () => {
    const remove = jest.fn();
    const onReset = jest.fn();
    await wrap(<ActiveChips chips={[{ key: "s", label: "Lunas", remove }, { key: "m", label: "Tunai", remove: () => undefined }]} onReset={onReset} />);
    await fireEvent.press(screen.getByLabelText("Hapus filter Lunas"));
    expect(remove).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("btn-filter-reset"));
    expect(onReset).toHaveBeenCalled();
  });
});

describe("ControlRow dan SectionBand", () => {
  it("ControlRow merender anak-anaknya", async () => {
    await wrap(<ControlRow><Text>satu</Text><Text>dua</Text></ControlRow>);
    expect(screen.getByText("satu")).toBeTruthy();
    expect(screen.getByText("dua")).toBeTruthy();
  });

  it("SectionBand merender pemisah", async () => {
    await wrap(<SectionBand />);
    expect(screen.toJSON()).toBeTruthy();
  });
});
