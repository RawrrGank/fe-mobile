import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { useOutlets } from "@/hooks/use-outlets";
import { useStockOutlet } from "@/hooks/use-stock-outlet";
import { ApiError } from "@/services/http";
import { outlets as outletService } from "@/services/outlets";
import { useOutletStore } from "@/store/outlet-store";
import { useIsFocused } from "expo-router";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn() },
  useFocusEffect: jest.fn(),
  useIsFocused: jest.fn(() => true),
}));
jest.mock("@/services/outlets", () => ({ outlets: { list: jest.fn() } }));

const list = outletService.list as jest.Mock;
let wrapper: ReturnType<typeof createQueryWrapper>["wrapper"];
const A = { id: "a", name: "Cabang A", isPrimary: false };
const B = { id: "b", name: "Pusat", isPrimary: true };

beforeEach(() => {
  jest.clearAllMocks();
  ({ wrapper } = createQueryWrapper());
  (useIsFocused as jest.Mock).mockReturnValue(true);
  useOutletStore.setState({ selectedOutletId: null, checkoutOutletId: null });
  list.mockResolvedValue([A, B]);
});

describe("useOutlets", () => {
  it("memuat outlet dengan status", async () => {
    const { result } = await renderHook(() => useOutlets("ACTIVE" as never), { wrapper });
    await waitFor(() => expect(result.current.value).toEqual([A, B]));
    expect(list).toHaveBeenCalledWith("ACTIVE");
  });

  it("tidak memuat saat layar tidak fokus atau disabled", async () => {
    (useIsFocused as jest.Mock).mockReturnValue(false);
    await renderHook(() => useOutlets(), { wrapper });
    await renderHook(() => useOutlets(undefined, false), { wrapper });
    expect(list).not.toHaveBeenCalled();
  });

  it("invalidate outlet memuat ulang", async () => {
    const { result } = await renderHook(() => useOutlets(), { wrapper });
    await waitFor(() => expect(result.current.value).toBeDefined());
    await act(async () => { useOutletStore.getState().invalidate(); });
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });
});

describe("useOutletFilter", () => {
  it("tanpa pilihan: Semua outlet", async () => {
    const { result } = await renderHook(() => useOutletFilter(), { wrapper });
    await waitFor(() => expect(result.current.outlets).toBeDefined());
    expect(result.current.outletName).toBe("Semua outlet");
    expect(result.current.outlet).toBeUndefined();
  });

  it("memilih outlet menampilkan namanya", async () => {
    const { result } = await renderHook(() => useOutletFilter(), { wrapper });
    await waitFor(() => expect(result.current.outlets).toBeDefined());
    await act(async () => result.current.selectOutlet("a"));
    expect(result.current.outletName).toBe("Cabang A");
    expect(result.current.outletId).toBe("a");
  });

  it("id tak dikenal memakai nama cadangan", async () => {
    useOutletStore.setState({ selectedOutletId: "zzz" });
    const { result } = await renderHook(() => useOutletFilter(), { wrapper });
    await waitFor(() => expect(result.current.outlets).toBeDefined());
    expect(result.current.outletName).toBe("Outlet terpilih");
  });
});

describe("useStockOutlet", () => {
  it("default ke outlet utama", async () => {
    const { result } = await renderHook(() => useStockOutlet(), { wrapper });
    await waitFor(() => expect(result.current.outletId).toBe("b"));
  });

  it("memakai pilihan tersimpan", async () => {
    useOutletStore.setState({ selectedOutletId: "a" });
    const { result } = await renderHook(() => useStockOutlet(), { wrapper });
    await waitFor(() => expect(result.current.outletId).toBe("a"));
  });

  it("choose dengan preferred memakai override lokal dan menyimpan pilihan", async () => {
    const { result } = await renderHook(() => useStockOutlet("b"), { wrapper });
    await waitFor(() => expect(result.current.outletId).toBe("b"));
    await act(async () => result.current.choose("a"));
    expect(result.current.outletId).toBe("a");
    expect(useOutletStore.getState().selectedOutletId).toBe("a");
  });

  it("recover menolak outlet hilang dan jatuh ke outlet utama", async () => {
    useOutletStore.setState({ selectedOutletId: "a" });
    const { result } = await renderHook(() => useStockOutlet(), { wrapper });
    await waitFor(() => expect(result.current.outletId).toBe("a"));
    let handled = false;
    await act(async () => { handled = result.current.recover(new ApiError(404, "x", "OUTLET_NOT_FOUND")); });
    expect(handled).toBe(true);
    expect(result.current.outletId).toBe("b");
    expect(useOutletStore.getState().selectedOutletId).toBeNull();
  });

  it("recover mengabaikan error lain dan outlet utama", async () => {
    const { result } = await renderHook(() => useStockOutlet(), { wrapper });
    await waitFor(() => expect(result.current.outletId).toBe("b"));
    expect(result.current.recover(new Error("x"))).toBe(false);
    expect(result.current.recover(new ApiError(500, "x", "OTHER"))).toBe(false);
    expect(result.current.recover(new ApiError(404, "x", "OUTLET_NOT_FOUND"))).toBe(false);
  });
});
