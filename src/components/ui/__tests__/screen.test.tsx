import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { router } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Screen, ScreenTitle } from "@/components/ui";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;

describe("Screen", () => {
  it("menampilkan children dan footer", async () => {
    await render(wrap(<Screen footer={<Text>Footer</Text>}><Text>Isi</Text></Screen>));
    expect(screen.getByText("Isi")).toBeTruthy();
    expect(screen.getByText("Footer")).toBeTruthy();
  });

  it("title tampil dan tanpa back tidak ada tombol kembali", async () => {
    await render(wrap(<Screen title="Judul"><Text>Isi</Text></Screen>));
    expect(screen.getByText("Judul")).toBeTruthy();
    expect(screen.queryByLabelText("Kembali")).toBeNull();
  });

  it("back fungsi kustom dipanggil", async () => {
    const back = jest.fn();
    await render(wrap(<Screen back={back}><Text>Isi</Text></Screen>));
    await fireEvent.press(screen.getByLabelText("Kembali"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("back=true memanggil router.back bila bisa", async () => {
    const r = router as unknown as { canGoBack?: jest.Mock; back: jest.Mock };
    r.canGoBack = jest.fn(() => true);
    await render(wrap(<Screen back><Text>Isi</Text></Screen>));
    await fireEvent.press(screen.getByLabelText("Kembali"));
    expect(r.back).toHaveBeenCalledTimes(1);
  });

  it("step menampilkan teks langkah", async () => {
    await render(wrap(<Screen step={3}><Text>Isi</Text></Screen>));
    expect(screen.getByText("Langkah 3 dari 10")).toBeTruthy();
  });

  it("totalSteps kustom", async () => {
    await render(wrap(<Screen step={2} totalSteps={4}><Text>Isi</Text></Screen>));
    expect(screen.getByText("Langkah 2 dari 4")).toBeTruthy();
  });

  it("headerRight tampil", async () => {
    await render(wrap(<Screen headerRight={<Text>Aksi</Text>}><Text>Isi</Text></Screen>));
    expect(screen.getByText("Aksi")).toBeTruthy();
  });

  it("scroll=false tetap menampilkan children", async () => {
    await render(wrap(<Screen scroll={false}><Text>Isi</Text></Screen>));
    expect(screen.getByText("Isi")).toBeTruthy();
  });

  it("onRefresh dihubungkan ke RefreshControl", async () => {
    const onRefresh = jest.fn();
    await render(wrap(<Screen onRefresh={onRefresh} refreshing={false}><Text>Isi</Text></Screen>));
    await fireEvent(screen.getByText("Isi"), "refresh");
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});

describe("ScreenTitle", () => {
  it("judul sebagai header, subtitle string dan node", async () => {
    const view = await render(<ScreenTitle title="Halo" subtitle="Sub" />);
    expect(screen.getByRole("header")).toBeTruthy();
    expect(screen.getByText("Sub")).toBeTruthy();
    await view.rerender(<ScreenTitle title="Halo" subtitle={<Text>Node</Text>} />);
    expect(screen.getByText("Node")).toBeTruthy();
  });

  it("tanpa subtitle", async () => {
    await render(<ScreenTitle title="Halo" />);
    expect(screen.getByText("Halo")).toBeTruthy();
  });
});
