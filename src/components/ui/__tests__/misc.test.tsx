import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Badge, Checkbox, Divider, EmptyState, ErrorView, Hero, LoadingView, Notice, OptionCard } from "@/components/ui";

describe("misc", () => {
  it("Badge menampilkan label", async () => {
    await render(<Badge label="Lunas" tone="ok" />);
    expect(screen.getByText("Lunas")).toBeTruthy();
  });

  it("Notice: judul, dan teks string", async () => {
    await render(<Notice title="Gagal" tone="err">Coba lagi nanti</Notice>);
    expect(screen.getByText("Gagal")).toBeTruthy();
    expect(screen.getByText("Coba lagi nanti")).toBeTruthy();
  });

  it("Notice satu elemen aksesibel dengan peran alert", async () => {
    await render(<Notice title="Gagal" tone="err">Coba lagi nanti</Notice>);
    const alert = screen.getByRole("alert");
    expect(alert.props.accessible).toBe(true);
  });

  it("Notice menerima children node", async () => {
    await render(<Notice><Text>Node</Text></Notice>);
    expect(screen.getByText("Node")).toBeTruthy();
  });

  it("Checkbox toggle dengan nilai kebalikan dan menandai checked", async () => {
    const onChange = jest.fn();
    const view = await render(<Checkbox checked={false} onChange={onChange} label="Setuju" />);
    expect(screen.getByRole("checkbox", { name: "Setuju" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
    await view.rerender(<Checkbox checked onChange={onChange} label="Setuju" />);
    expect(screen.getByRole("checkbox")).toBeChecked();
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("Checkbox disabled tidak memanggil onChange", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} onChange={onChange} label="Setuju" disabled />);
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("OptionCard: judul, deskripsi, tag, onPress, selected", async () => {
    const onPress = jest.fn();
    await render(<OptionCard title="Tunai" description="Bayar tunai" tag="Segera Hadir" icon="cash" selected chevron onPress={onPress} />);
    expect(screen.getByText("Tunai")).toBeTruthy();
    expect(screen.getByText("Bayar tunai")).toBeTruthy();
    expect(screen.getByText("Segera Hadir")).toBeTruthy();
    expect(screen.getByRole("button")).toBeSelected();
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("OptionCard memakai titleNode dan disabled mencegah onPress", async () => {
    const onPress = jest.fn();
    await render(<OptionCard titleNode={<Text>Kustom</Text>} onPress={onPress} disabled />);
    expect(screen.getByText("Kustom")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("Hero dan Divider dirender", async () => {
    await expect(render(<><Hero icon="check" /><Hero icon="alert" warn /><Divider /></>)).resolves.toBeDefined();
  });

  it("EmptyState: judul, subtitle opsional, dan action", async () => {
    await render(<EmptyState title="Kosong" subtitle="Belum ada data" action={<Text>Aksi</Text>} />);
    expect(screen.getByText("Kosong")).toBeTruthy();
    expect(screen.getByText("Belum ada data")).toBeTruthy();
    expect(screen.getByText("Aksi")).toBeTruthy();
  });

  it("EmptyState tanpa subtitle", async () => {
    await render(<EmptyState title="Kosong" />);
    expect(screen.queryByText("Belum ada data")).toBeNull();
  });

  it("LoadingView: label default dan kustom", async () => {
    const view = await render(<LoadingView />);
    expect(screen.getByText("Memuat…")).toBeTruthy();
    await view.rerender(<LoadingView label="Tunggu" />);
    expect(screen.getByText("Tunggu")).toBeTruthy();
  });

  it("ErrorView: pesan dan tombol coba lagi", async () => {
    const onRetry = jest.fn();
    await render(<ErrorView message="Gagal memuat" onRetry={onRetry} />);
    expect(screen.getByText("Gagal memuat")).toBeTruthy();
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("ErrorView tanpa onRetry tidak menampilkan tombol", async () => {
    await render(<ErrorView message="Gagal" />);
    expect(screen.queryByText("Coba lagi")).toBeNull();
  });
});
