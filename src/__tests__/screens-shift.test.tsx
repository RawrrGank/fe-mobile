import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { Alert, type AlertButton } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ShiftScreen from "@/app/kasir/shift/index";
import { ApiError, NetworkError } from "@/services/http";
import { shifts, type Shift } from "@/services/shifts";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

const mockFlags = { shifts: true };
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  Redirect: () => null,
}));
jest.mock("@/services/shifts", () =>
  Object.defineProperty({ ...jest.requireActual("@/services/shifts") }, "shiftsEnabled", { get: () => mockFlags.shifts }));

const outlet = { id: "o1", code: "A", name: "Kemang" };
const shift: Shift = {
  id: "s1", status: "OPEN", outlet, cashierId: "c1", cashierName: "Andi", openedAt: "2026-12-28T01:00:00Z", closedAt: null, openingCash: 100_000,
  cash: { count: 2, amount: 50_000 }, qris: { count: 1, amount: 20_000 }, cashRefund: { count: 0, amount: 0 }, expectedCash: 150_000, pendingCount: 0,
  countedCash: null, difference: null, note: null,
};
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><ShiftScreen /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
/** Menekan tombol terakhir (aksi) pada dialog konfirmasi. */
const confirm = async (alert: jest.SpyInstance) => {
  await waitFor(() => expect(alert).toHaveBeenCalled());
  await act(async () => { (alert.mock.lastCall![2] as AlertButton[]).at(-1)!.onPress!(); });
};

beforeEach(async () => {
  jest.clearAllMocks();
  mockFlags.shifts = true;
  await useAuthStore.getState().login({ id: "c1", fullName: "Andi", email: "", role: "CASHIER", outlet } as never);
  jest.spyOn(shifts, "list").mockResolvedValue({ data: [], meta: { page: 1, perPage: 20, total: 0, totalPages: 0 } });
});
afterEach(() => jest.restoreAllMocks());

it("tanpa backend: layar tidak memanggil API", async () => {
  mockFlags.shifts = false;
  const current = jest.spyOn(shifts, "current");
  await open();
  expect(current).not.toHaveBeenCalled();
});

it("buka shift: modal kosong ditolak, nominal terkirim sebagai angka", async () => {
  jest.spyOn(shifts, "current").mockResolvedValue(null);
  const start = jest.spyOn(shifts, "open").mockResolvedValue(shift);
  await open();
  await fireEvent.press(await screen.findByTestId("btn-open-shift"));
  expect(screen.getByText(/Isi modal awal/)).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByTestId("input-opening-cash"), "100.000");
  await fireEvent.press(screen.getByTestId("btn-open-shift"));
  await waitFor(() => expect(start).toHaveBeenCalledWith({ requestId: expect.any(String), openingCash: 100_000 }));
});

it("tutup shift: selisih wajib dijelaskan, dan mencoba lagi setelah koneksi putus memakai kunci yang sama", async () => {
  jest.spyOn(shifts, "current").mockResolvedValue(shift);
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  const close = jest.spyOn(shifts, "close").mockRejectedValueOnce(new NetworkError("Koneksi putus")).mockResolvedValue({ ...shift, status: "CLOSED" });
  await open();
  await fireEvent.changeText(await screen.findByTestId("input-counted-cash"), "145000");
  expect(screen.getByText("Kurang Rp5.000")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("btn-close-shift"));
  expect(screen.getByText(/Jelaskan selisihnya/)).toBeTruthy();
  expect(alert).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByTestId("input-shift-note"), "Salah kembalian");
  await fireEvent.press(screen.getByTestId("btn-close-shift"));
  await confirm(alert);
  await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("btn-close-shift"));
  await confirm(alert);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: "/kasir/shift/[id]", params: { id: "s1" } }));
  expect(close).toHaveBeenCalledTimes(2);
  expect(close.mock.calls[0]).toEqual(["s1", { requestId: expect.any(String), countedCash: 145_000, expectedCash: 150_000, note: "Salah kembalian" }]);
  expect(close.mock.calls[1]).toEqual(close.mock.calls[0]);
});

it("ada transaksi baru saat menutup: angka dimuat ulang dan shift tidak ditutup diam-diam", async () => {
  jest.spyOn(shifts, "current").mockResolvedValueOnce(shift).mockResolvedValue({ ...shift, expectedCash: 170_000 });
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  jest.spyOn(shifts, "close").mockRejectedValue(new ApiError(409, "x", "SHIFT_TOTALS_CHANGED"));
  await open();
  await fireEvent.changeText(await screen.findByTestId("input-counted-cash"), "150000");
  await fireEvent.press(screen.getByTestId("btn-close-shift"));
  await confirm(alert);
  expect(await screen.findByText(/Ada transaksi baru/)).toBeTruthy();
  expect(screen.getByText("Kurang Rp20.000")).toBeTruthy();
  expect(router.push).not.toHaveBeenCalled();
});
