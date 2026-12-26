import { fireEvent, render, screen } from "@testing-library/react-native";
import { wibDay } from "@/lib/format";
import { RevenueChart } from "../revenue-chart";

const today = wibDay(new Date());

describe("RevenueChart", () => {
  it("menampilkan total 7 hari dan tombol batang per hari", async () => {
    await render(<RevenueChart daily={[{ date: today, total: 150000, count: 3 }]} />);
    expect(screen.getByText("QRIS 7 hari")).toBeTruthy();
    expect(screen.getByText("Hari ini")).toBeTruthy();
    expect(screen.getAllByText("Rp150.000").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button")).toHaveLength(7);
    expect(screen.getByLabelText(/, hari ini: Rp150\.000/)).toBeTruthy();
  });

  it("hide menyembunyikan nominal", async () => {
    await render(<RevenueChart daily={[{ date: today, total: 150000, count: 3 }]} hide />);
    expect(screen.getByText("Rp••••••")).toBeTruthy();
    expect(screen.queryByText("Rp150.000")).toBeNull();
    expect(screen.getByLabelText("Uang masuk 7 hari terakhir disembunyikan")).toBeTruthy();
  });

  it("belum ada data menampilkan tanda strip", async () => {
    await render(<RevenueChart />);
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("error menampilkan pesan dan Coba lagi memanggil onRetry", async () => {
    const onRetry = jest.fn();
    await render(<RevenueChart error="Jaringan putus" onRetry={onRetry} />);
    expect(screen.getByText(/Grafik belum tersedia: Jaringan putus/)).toBeTruthy();
    expect(screen.queryAllByRole("button").length).toBe(1);
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(onRetry).toHaveBeenCalled();
  });

  it("mengetuk batang memanggil onPick dengan indeks, dan batang terpilih dilepas", async () => {
    const onPick = jest.fn();
    const { rerender } = await render(<RevenueChart daily={[]} onPick={onPick} />);
    await fireEvent.press(screen.getAllByRole("button")[2]);
    expect(onPick).toHaveBeenLastCalledWith(2);
    await rerender(<RevenueChart daily={[]} onPick={onPick} picked={2} />);
    await fireEvent.press(screen.getAllByRole("button")[2]);
    expect(onPick).toHaveBeenLastCalledWith(null);
  });

  it("tautan Lihat laporan hanya muncul bila onOpenReports ada", async () => {
    const onOpen = jest.fn();
    const { rerender } = await render(<RevenueChart daily={[]} />);
    expect(screen.queryByTestId("link-reports")).toBeNull();
    await rerender(<RevenueChart daily={[]} onOpenReports={onOpen} />);
    await fireEvent.press(screen.getByTestId("link-reports"));
    expect(onOpen).toHaveBeenCalled();
  });
});
