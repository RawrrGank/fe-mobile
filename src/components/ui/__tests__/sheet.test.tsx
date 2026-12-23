import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BottomSheet, SheetOption } from "@/components/ui";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;

describe("BottomSheet", () => {
  it("visible menampilkan judul dan children", async () => {
    await render(wrap(<BottomSheet visible onClose={() => undefined} title="Pilih"><Text>Isi</Text></BottomSheet>));
    expect(screen.getByText("Pilih")).toBeTruthy();
    expect(screen.getByText("Isi")).toBeTruthy();
  });

  it("tidak visible tidak menampilkan isi", async () => {
    await render(wrap(<BottomSheet visible={false} onClose={() => undefined} title="Pilih"><Text>Isi</Text></BottomSheet>));
    expect(screen.queryByText("Isi")).toBeNull();
  });

  it("menekan area gelap menutup", async () => {
    const onClose = jest.fn();
    await render(wrap(<BottomSheet visible onClose={onClose} title="Pilih"><Text>Isi</Text></BottomSheet>));
    await fireEvent.press(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dismissable=false tidak bisa ditutup lewat backdrop", async () => {
    const onClose = jest.fn();
    await render(wrap(<BottomSheet visible onClose={onClose} title="Pilih" dismissable={false}><Text>Isi</Text></BottomSheet>));
    expect(screen.queryByLabelText("Tutup")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("SheetOption", () => {
  it("onPress dan selected", async () => {
    const onPress = jest.fn();
    await render(<SheetOption label="Satu" selected onPress={onPress} />);
    expect(screen.getByRole("button")).toBeSelected();
    await fireEvent.press(screen.getByText("Satu"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("disabled tidak memanggil onPress", async () => {
    const onPress = jest.fn();
    await render(<SheetOption label="Satu" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByText("Satu"));
    expect(onPress).not.toHaveBeenCalled();
  });
});
