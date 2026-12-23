import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PeriodSheet } from "../period-sheet";
import { recentMonths, type Period } from "../period";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const setup = async (value: Period) => {
  const onChange = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <PeriodSheet value={value} onChange={onChange} onClose={onClose} />
    </SafeAreaProvider>,
  );
  return { onChange, onClose };
};

describe("PeriodSheet", () => {
  it("menampilkan preset, bulan, dan pintu ke kalender", async () => {
    await setup("today");
    ["Hari ini", "Kemarin", "7 hari terakhir", "30 hari terakhir"].forEach((l) => expect(screen.getByText(l)).toBeTruthy());
    expect(screen.getAllByTestId(/^month-/)).toHaveLength(6);
    expect(screen.getByTestId("btn-period-calendar")).toBeTruthy();
  });

  it("preset yang aktif ditandai terpilih", async () => {
    await setup("7d");
    expect(screen.getByRole("button", { name: "7 hari terakhir" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Hari ini" })).not.toBeSelected();
  });

  it("memilih preset memanggil onChange lalu onClose", async () => {
    const { onChange, onClose } = await setup("today");
    await fireEvent.press(screen.getByText("30 hari terakhir"));
    expect(onChange).toHaveBeenCalledWith("30d");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("memilih bulan", async () => {
    const month = recentMonths()[2];
    const { onChange, onClose } = await setup("today");
    await fireEvent.press(screen.getByTestId(`month-${month}`));
    expect(onChange).toHaveBeenCalledWith(month);
    expect(onClose).toHaveBeenCalled();
  });

  it("bulan aktif ditandai terpilih", async () => {
    const month = recentMonths()[1];
    await setup(month);
    expect(screen.getByTestId(`month-${month}`)).toBeSelected();
  });

  it("kalender: pilih satu hari lalu terapkan menjadi rentang satu hari", async () => {
    const { onChange, onClose } = await setup("today");
    await fireEvent.press(screen.getByTestId("btn-period-calendar"));
    expect(screen.getByText("Pilih tanggal")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-apply-range"));
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0][0];
    expect(arg.dateFrom).toBe(arg.dateTo);
    expect(onClose).toHaveBeenCalled();
  });

  it("nilai rentang kustom langsung membuka kalender dan bisa kembali ke pilihan cepat", async () => {
    await setup({ dateFrom: "2026-12-10", dateTo: "2026-12-12" });
    expect(screen.getByText("Pilih tanggal")).toBeTruthy();
    expect(screen.getByText("10–12 Des · 3 hari")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-period-presets"));
    expect(screen.getByText("Periode")).toBeTruthy();
  });
});
