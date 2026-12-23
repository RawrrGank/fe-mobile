import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Settlement } from "@/types";
import { SettlementList } from "../settlement-list";

const item = (over: Partial<Settlement> = {}): Settlement => ({
  id: "s1",
  outlet: { id: "o1", name: "Outlet Satu" } as Settlement["outlet"],
  status: "SUCCESS",
  createdAt: "2026-12-22T09:00:00Z",
  periodStart: "2026-12-22T02:00:00Z",
  periodEnd: "2026-12-22T09:00:00Z",
  accountNumberMasked: "******1234",
  accountHolderName: "Budi",
  failureReason: null,
  transactionCount: 3,
  grossAmount: 100000,
  mdrAmount: 700,
  netAmount: 99300,
  ...over,
});

describe("SettlementList", () => {
  it("kosong menampilkan keadaan kosong", async () => {
    await render(<SettlementList items={[]} onPress={() => undefined} />);
    expect(screen.getByText("Belum ada settlement")).toBeTruthy();
  });

  it("menampilkan waktu WIB, nominal bersih, status, dan outlet", async () => {
    await render(<SettlementList items={[item()]} onPress={() => undefined} />);
    expect(screen.getByText("Settlement 16.00 WIB")).toBeTruthy();
    expect(screen.getByText("Rp99.300")).toBeTruthy();
    expect(screen.getByText("Berhasil")).toBeTruthy();
    expect(screen.getByText("Outlet Satu")).toBeTruthy();
    expect(screen.getByText(/Transaksi 09\.00–16\.00/)).toBeTruthy();
  });

  it("status gagal dan outlet tidak diketahui", async () => {
    await render(<SettlementList items={[item({ status: "FAILED", outlet: null })]} onPress={() => undefined} />);
    expect(screen.getByText("Gagal")).toBeTruthy();
    expect(screen.getByText("Outlet tidak diketahui")).toBeTruthy();
  });

  it("ketuk memanggil onPress dengan item", async () => {
    const onPress = jest.fn();
    const data = item();
    await render(<SettlementList items={[data]} onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledWith(data);
  });
});
