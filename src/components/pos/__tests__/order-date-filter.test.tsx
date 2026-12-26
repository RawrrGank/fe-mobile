import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { isoToDdmmyyyy, wibDay } from "@/lib/format";
import { OrderDateFilter, type OrderDateFilterValue } from "../order-date-filter";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const today = wibDay(new Date());
const todayText = isoToDdmmyyyy(today);

const setup = async (value: OrderDateFilterValue, chip = false) => {
  const onChange = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <OrderDateFilter value={value} onChange={onChange} chip={chip} />
    </SafeAreaProvider>,
  );
  return { onChange };
};

describe("OrderDateFilter (select)", () => {
  it("menampilkan label pilihan aktif", async () => {
    await setup("7d");
    expect(screen.getByText("Tanggal transaksi")).toBeTruthy();
    expect(screen.getByText("7 hari")).toBeTruthy();
  });

  it("memilih preset langsung memanggil onChange", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("30 hari"));
    expect(onChange).toHaveBeenCalledWith("30d");
  });

  it("Semua tanggal mengirim nilai all", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Semua tanggal"));
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("Rentang tanggal membuka isian tanggal berisi hari ini dan Batal menutupnya", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    expect(screen.getAllByDisplayValue(todayText)).toHaveLength(2);
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Batal"));
    expect(screen.queryByText("Terapkan tanggal")).toBeNull();
  });

  it("menerapkan rentang valid mengirim dateFrom dan dateTo ISO", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: today, dateTo: today });
  });

  it("tanggal tidak valid menampilkan pesan di kedua kolom", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal awal (DD/MM/YYYY)"), "31022026");
    await fireEvent.changeText(screen.getByLabelText("Tanggal akhir (DD/MM/YYYY)"), "12");
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(screen.getByText("Masukkan tanggal awal yang valid.")).toBeTruthy();
    expect(screen.getByText("Masukkan tanggal akhir yang valid.")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("input tanggal dimask menjadi DD/MM/YYYY", async () => {
    await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal awal (DD/MM/YYYY)"), "01022026");
    expect(screen.getByDisplayValue("01/02/2026")).toBeTruthy();
  });

  it("tanggal akhir sebelum tanggal awal ditolak", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal awal (DD/MM/YYYY)"), "10122025");
    await fireEvent.changeText(screen.getByLabelText("Tanggal akhir (DD/MM/YYYY)"), "09122025");
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(screen.getByText("Tanggal akhir harus sama atau setelah tanggal awal.")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("tanggal akhir melebihi hari ini ditolak", async () => {
    await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal akhir (DD/MM/YYYY)"), "01012999");
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(screen.getByText("Tanggal akhir tidak boleh melebihi hari ini.")).toBeTruthy();
  });

  it("rentang lebih dari 6 bulan ditolak", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal awal (DD/MM/YYYY)"), "01012020");
    await fireEvent.changeText(screen.getByLabelText("Tanggal akhir (DD/MM/YYYY)"), "02082020");
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(screen.getByText("Rentang maksimal 6 bulan.")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("rentang tepat 6 bulan diterima", async () => {
    const { onChange } = await setup("today");
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.changeText(screen.getByLabelText("Tanggal awal (DD/MM/YYYY)"), "31082020");
    await fireEvent.changeText(screen.getByLabelText("Tanggal akhir (DD/MM/YYYY)"), "28022021");
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: "2020-08-31", dateTo: "2021-02-28" });
  });

  it("nilai rentang aktif mengisi ulang isian saat Rentang tanggal dipilih", async () => {
    await setup({ dateFrom: "2026-11-01", dateTo: "2026-11-15" });
    await fireEvent.press(screen.getByLabelText("Tanggal transaksi"));
    await fireEvent.press(screen.getAllByText(/2026/).at(-1)!);
    expect(screen.getByDisplayValue("01/11/2026")).toBeTruthy();
    expect(screen.getByDisplayValue("15/11/2026")).toBeTruthy();
  });
});

describe("OrderDateFilter (chip)", () => {
  it("menampilkan chip dengan label aktif; default Hari ini", async () => {
    await setup("yesterday", true);
    expect(screen.getByTestId("chip-date-filter")).toBeTruthy();
    expect(screen.getByText("Kemarin")).toBeTruthy();
  });

  it("memilih preset menutup sheet dan memanggil onChange", async () => {
    const { onChange } = await setup("today", true);
    await fireEvent.press(screen.getByTestId("chip-date-filter"));
    expect(screen.getByLabelText("Tanggal transaksi")).toBeTruthy();
    await fireEvent.press(screen.getByText("7 hari"));
    expect(onChange).toHaveBeenCalledWith("7d");
    expect(screen.queryByLabelText("Tanggal transaksi")).toBeNull();
  });

  it("rentang kustom: terapkan menutup sheet", async () => {
    const { onChange } = await setup("today", true);
    await fireEvent.press(screen.getByTestId("chip-date-filter"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    expect(screen.getByText("Terapkan tanggal")).toBeTruthy();
    await fireEvent.press(screen.getByText("Terapkan tanggal"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: today, dateTo: today });
    expect(screen.queryByText("Terapkan tanggal")).toBeNull();
  });

  it("Batal kembali ke daftar pilihan", async () => {
    await setup("today", true);
    await fireEvent.press(screen.getByTestId("chip-date-filter"));
    await fireEvent.press(screen.getByText("Rentang tanggal"));
    await fireEvent.press(screen.getByText("Batal"));
    expect(screen.getByText("Semua tanggal")).toBeTruthy();
  });

  it("chip memakai label rentang saat nilai kustom", async () => {
    await setup({ dateFrom: "2026-11-01", dateTo: "2026-11-15" }, true);
    expect(screen.getByText(/2026/)).toBeTruthy();
    expect(screen.queryByText("Hari ini")).toBeNull();
  });
});
