import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { FlatRow, SummaryCard } from "@/components/ui";

describe("FlatRow", () => {
  it("menampilkan judul, subtitle, dan link", async () => {
    await render(<FlatRow title="Notifikasi" subtitle="Aktif" link="Ubah" />);
    expect(screen.getByText("Notifikasi")).toBeTruthy();
    expect(screen.getByText("Aktif")).toBeTruthy();
    expect(screen.getByText("Ubah")).toBeTruthy();
  });

  it("tanpa onPress bukan tombol", async () => {
    await render(<FlatRow title="Info" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("onPress terpanggil dan label aksesibilitas menggabungkan teks", async () => {
    const onPress = jest.fn();
    await render(<FlatRow title="Notifikasi" subtitle="Aktif" link="Ubah" onPress={onPress} chevron icon="bell" />);
    await fireEvent.press(screen.getByRole("button", { name: "Notifikasi, Aktif, Ubah" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("disabled tidak memanggil onPress", async () => {
    const onPress = jest.fn();
    await render(<FlatRow title="Terkunci" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText("Terkunci"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("mendukung dot, right, danger, dan tone", async () => {
    await render(<FlatRow title="Keluar" dot="#f00" right={<Text>R</Text>} danger tone="alert" topBorder bottomBorder={false} />);
    expect(screen.getByText("R")).toBeTruthy();
  });
});

describe("SummaryCard", () => {
  it.each(["teal", "arc"] as const)("menampilkan top dan bottom (%s)", async (variant) => {
    await render(<SummaryCard variant={variant} top={<Text>ATAS</Text>} bottom={<Text>BAWAH</Text>} />);
    expect(screen.getByText("ATAS")).toBeTruthy();
    expect(screen.getByText("BAWAH")).toBeTruthy();
  });

  it("bottom opsional", async () => {
    await render(<SummaryCard top={<Text>ATAS</Text>} />);
    expect(screen.getByText("ATAS")).toBeTruthy();
  });
});
