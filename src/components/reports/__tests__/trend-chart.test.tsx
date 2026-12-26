import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TrendChart, type ChartBar } from "../trend-chart";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const bar = (n: number, value: number, tick = true): ChartBar => ({ key: `d${n}`, axis: `T${n}`, tick, long: `Hari ke-${n}`, value });
const bars = [bar(1, 100), bar(2, 200), bar(3, 0)];
const format = (v: number) => `Rp${v}`;
const short = (v: number) => `${v / 100}`;

const setup = async (props: Partial<Parameters<typeof TrendChart>[0]> = {}) => {
  const fn = { onMode: jest.fn(), onCompare: jest.fn(), onPick: jest.fn() };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <TrendChart mode="day" modes={["day", "hour"]} compare={false} compareLabel={null} bars={bars} previous={null}
        picked={1} format={format} short={short} {...fn} {...props} />
    </SafeAreaProvider>,
  );
  return fn;
};

describe("TrendChart", () => {
  it("tanpa data tidak crash dan tidak menampilkan apa pun", async () => {
    await setup({ bars: [], picked: 0 });
    expect(screen.queryByText("Uang masuk per hari")).toBeNull();
  });

  it("indeks terpilih di luar rentang setelah bar menyusut tidak crash", async () => {
    await setup({ picked: 5 });
    expect(screen.queryByText("Uang masuk per hari")).toBeNull();
    expect(screen.queryByText("Hari ke-3")).toBeNull();
  });

  it("judul mengikuti mode dan readout menampilkan bar terpilih", async () => {
    await setup();
    expect(screen.getByText("Uang masuk per hari")).toBeTruthy();
    expect(screen.getByText("Hari ke-2")).toBeTruthy();
    expect(screen.getByText("Rp200")).toBeTruthy();
    await screen.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <TrendChart mode="hour" modes={["day", "hour"]} onMode={() => undefined} compare={false} onCompare={() => undefined}
          compareLabel={null} bars={bars} previous={null} picked={0} onPick={() => undefined} format={format} short={short} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText("Transaksi per jam")).toBeTruthy();
  });

  it("mengetuk bar memanggil onPick dengan indeksnya", async () => {
    const { onPick } = await setup();
    await fireEvent.press(screen.getByLabelText("Hari ke-3, Rp0"));
    expect(onPick).toHaveBeenCalledWith(2);
  });

  it("bar terpilih ditandai selected", async () => {
    await setup();
    expect(screen.getByLabelText("Hari ke-2, Rp200").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByLabelText("Hari ke-1, Rp100").props.accessibilityState).toMatchObject({ selected: false });
  });

  it("toggle mode muncul jika ada lebih dari satu mode dan memanggil onMode", async () => {
    const { onMode } = await setup();
    await fireEvent.press(screen.getByTestId("chart-mode-hour"));
    expect(onMode).toHaveBeenCalledWith("hour");
    expect(screen.getByTestId("chart-mode-day").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("satu mode menyembunyikan toggle", async () => {
    await setup({ modes: ["hour"], mode: "hour" });
    expect(screen.queryByTestId("chart-mode-hour")).toBeNull();
  });

  it("tanpa compareLabel tidak ada saklar bandingkan", async () => {
    await setup();
    expect(screen.queryByTestId("switch-compare")).toBeNull();
  });

  it("saklar bandingkan membalik nilai lewat onCompare", async () => {
    const { onCompare } = await setup({ compareLabel: "9–15 Des" });
    expect(screen.getByText("Bandingkan dengan 9–15 Des")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("switch-compare"));
    expect(onCompare).toHaveBeenCalledWith(true);
  });

  it("perbandingan aktif: menampilkan pembanding, legenda, dan persentase naik", async () => {
    await setup({ compare: true, compareLabel: "9–15 Des", previous: [bar(1, 50), bar(2, 100), bar(3, 0)] });
    expect(screen.getByText("Periode ini", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(/vs Hari ke-2 Rp100/)).toBeTruthy();
    expect(screen.getByText(/▲ 100,0%/)).toBeTruthy();
    expect(screen.getByLabelText("Hari ke-2, Rp200, sebelumnya Rp100")).toBeTruthy();
  });

  it("perbandingan turun menampilkan segitiga turun", async () => {
    await setup({ compare: true, compareLabel: "x", previous: [bar(1, 50), bar(2, 400), bar(3, 0)] });
    expect(screen.getByText(/▼ 50,0%/)).toBeTruthy();
  });

  it("pembanding bernilai nol tidak menampilkan persentase", async () => {
    await setup({ compare: true, compareLabel: "x", picked: 2, previous: [bar(1, 50), bar(2, 400), bar(3, 0)] });
    expect(screen.queryByText(/[▲▼]/)).toBeNull();
  });

  it("panjang pembanding berbeda diabaikan", async () => {
    await setup({ compare: true, compareLabel: "x", previous: [bar(1, 50)] });
    expect(screen.queryByText("Periode ini", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText(/vs /)).toBeNull();
  });

  it("label sumbu hanya untuk tick atau bar terpilih", async () => {
    await setup({ bars: [bar(1, 100, false), bar(2, 200, false), bar(3, 300, true)], picked: 0 });
    expect(screen.getByText("T1", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("T2", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText("T3", { includeHiddenElements: true })).toBeTruthy();
  });

  it("30 hari: label yang menabrak tanggal terpilih disembunyikan", async () => {
    // Like the report: a tick every 5 days, and the picked day (index 17) sits 2–3 columns from two ticks.
    const month = Array.from({ length: 30 }, (_, i) => ({ ...bar(i, 100, i % 5 === 0), axis: `${i} Des` }));
    await setup({ bars: month, picked: 17 });
    await fireEvent(screen.getByTestId("chart-axis", { includeHiddenElements: true }), "layout",
      { nativeEvent: { layout: { width: 360 } } });
    const label = (text: string) => screen.queryByText(text, { includeHiddenElements: true });
    expect(label("17 Des")).toBeTruthy();
    expect(label("15 Des")).toBeNull();
    expect(label("20 Des")).toBeNull();
    expect(label("10 Des")).toBeTruthy();
    expect(label("25 Des")).toBeTruthy();
  });

  it("label di ujung digeser ke dalam agar tidak keluar dari grafik", async () => {
    const month = Array.from({ length: 30 }, (_, i) => ({ ...bar(i, 100, i === 0 || i === 14 || i === 29), axis: `${i} Des` }));
    await setup({ bars: month, picked: 14 });
    await fireEvent(screen.getByTestId("chart-axis", { includeHiddenElements: true }), "layout",
      { nativeEvent: { layout: { width: 360 } } });
    const shift = (text: string) =>
      StyleSheet.flatten(screen.getByText(text, { includeHiddenElements: true }).props.style).transform[0].translateX;
    // Columns are 12 wide: "0 Des" (35 wide) moves right, "29 Des" (42 wide) moves left, the middle stays.
    expect(shift("0 Des")).toBe(11.5);
    expect(shift("29 Des")).toBe(-15);
    expect(shift("14 Des")).toBe(0);
  });

  it("labelPicked mati: hanya tick rutin, bar terpilih tidak menambah atau menyembunyikan label", async () => {
    const month = Array.from({ length: 30 }, (_, i) => ({ ...bar(i, 100, i === 11 || i === 18), axis: `${i} Des` }));
    await setup({ bars: month, picked: 17, labelPicked: false });
    const label = (text: string) => screen.queryByText(text, { includeHiddenElements: true });
    expect(label("17 Des")).toBeNull();
    expect(label("11 Des")).toBeTruthy();
    expect(label("18 Des")).toBeTruthy();
  });

  it("nilai singkat tampil di atas bar terpilih", async () => {
    await setup();
    expect(screen.getByText("2")).toBeTruthy();
  });
});
