import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { Card, Chip, ChipRow, InfoRow, ListItem, PagedFooter, Stat, Stepper } from "@/components/ui";

describe("Card, InfoRow, Stat", () => {
  it("Card menampilkan children", async () => {
    await render(<Card><Text>Isi</Text></Card>);
    expect(screen.getByText("Isi")).toBeTruthy();
  });

  it("InfoRow menampilkan label dan nilai string maupun node", async () => {
    await render(<><InfoRow label="Nama" value="Budi" /><InfoRow label="Status" value={<Text>Aktif</Text>} last strong /></>);
    expect(screen.getByText("Nama")).toBeTruthy();
    expect(screen.getByText("Budi")).toBeTruthy();
    expect(screen.getByText("Aktif")).toBeTruthy();
  });

  it("Stat menampilkan label, nilai, dan hint opsional", async () => {
    const view = await render(<Stat label="Omzet" value="Rp 10.000" />);
    expect(screen.getByText("Omzet")).toBeTruthy();
    expect(screen.getByText("Rp 10.000")).toBeTruthy();
    expect(screen.queryByText("hari ini")).toBeNull();
    await view.rerender(<Stat label="Omzet" value="Rp 10.000" hint="hari ini" />);
    expect(screen.getByText("hari ini")).toBeTruthy();
  });
});

describe("Chip dan ChipRow", () => {
  it("Chip memanggil onPress dan menandai selected", async () => {
    const onPress = jest.fn();
    await render(<Chip label="Hari ini" selected onPress={onPress} dropdown />);
    expect(screen.getByRole("button")).toBeSelected();
    await fireEvent.press(screen.getByText("Hari ini"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("Chip disabled tidak memanggil onPress", async () => {
    const onPress = jest.fn();
    await render(<Chip label="X" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByText("X"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it.each([false, true])("ChipRow (wrap=%s) menandai nilai terpilih dan memanggil onChange", async (wrap) => {
    const onChange = jest.fn();
    await render(
      <ChipRow options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} value="a" onChange={onChange} wrap={wrap} />,
    );
    expect(screen.getByRole("button", { name: "A" })).toBeSelected();
    expect(screen.getByRole("button", { name: "B" })).not.toBeSelected();
    await fireEvent.press(screen.getByText("B"));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});

describe("ListItem", () => {
  it("tanpa onPress bukan tombol", async () => {
    await render(<ListItem title="Profil" subtitle="Detail" icon="user" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Detail")).toBeTruthy();
  });

  it("onPress terpanggil", async () => {
    const onPress = jest.fn();
    await render(<ListItem title="Profil" onPress={onPress} right={<Text>R</Text>} />);
    await fireEvent.press(screen.getByText("Profil"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText("R")).toBeTruthy();
  });

  it("subtitle berupa node dirender apa adanya", async () => {
    await render(<ListItem title="Profil" subtitle={<Text>Node</Text>} />);
    expect(screen.getByText("Node")).toBeTruthy();
  });
});

describe("Stepper", () => {
  it("tombol kurang dan tambah memanggil handler", async () => {
    const onDec = jest.fn();
    const onInc = jest.fn();
    await render(<Stepper value={3} onDec={onDec} onInc={onInc} label="kopi" />);
    expect(screen.getByText("3")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Kurangi kopi"));
    await fireEvent.press(screen.getByLabelText("Tambah kopi"));
    expect(onDec).toHaveBeenCalledTimes(1);
    expect(onInc).toHaveBeenCalledTimes(1);
  });

  it("area sentuh minimal 48dp (S32)", async () => {
    await render(<Stepper value={1} onDec={() => undefined} onInc={() => undefined} label="kopi" />);
    for (const label of ["Kurangi kopi", "Tambah kopi"]) {
      const style = StyleSheet.flatten(screen.getByLabelText(label).props.style);
      expect(style.width).toBeGreaterThanOrEqual(48);
      expect(style.height).toBeGreaterThanOrEqual(48);
    }
  });

  it("incDisabled mencegah tambah", async () => {
    const onInc = jest.fn();
    await render(<Stepper value={5} onDec={() => undefined} onInc={onInc} incDisabled label="kopi" />);
    await fireEvent.press(screen.getByLabelText("Tambah kopi"));
    expect(onInc).not.toHaveBeenCalled();
  });
});

describe("PagedFooter", () => {
  const base = { loading: false, error: "", hasNext: false, onRetry: jest.fn(), onMore: jest.fn() };

  it("hasNext menampilkan tombol muat lebih banyak", async () => {
    const onMore = jest.fn();
    await render(<PagedFooter {...base} hasNext onMore={onMore} />);
    await fireEvent.press(screen.getByText("Muat Lebih Banyak"));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it("loading menyembunyikan tombol muat lebih banyak", async () => {
    await render(<PagedFooter {...base} loading hasNext />);
    expect(screen.queryByText("Muat Lebih Banyak")).toBeNull();
  });

  it("error menampilkan pesan dan tombol coba lagi", async () => {
    const onRetry = jest.fn();
    await render(<PagedFooter {...base} error="Gagal" hasNext onRetry={onRetry} />);
    expect(screen.getByText("Gagal")).toBeTruthy();
    expect(screen.queryByText("Muat Lebih Banyak")).toBeNull();
    await fireEvent.press(screen.getByText("Coba Lagi"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("akhir daftar tidak menampilkan apa pun", async () => {
    await render(<PagedFooter {...base} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
