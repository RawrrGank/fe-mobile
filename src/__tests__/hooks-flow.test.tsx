import { act, renderHook, waitFor } from "@testing-library/react-native";

import { usePagedList } from "@/hooks/use-paged-list";
import { useApiQuery } from "@/hooks/use-api-query";
import { useStepNav } from "@/hooks/use-step-nav";
import { useNoteTemplates } from "@/hooks/use-note-templates";
import { router, useFocusEffect } from "expo-router";
import { useOnboarding } from "@/store/onboarding-store";
import { noteTemplates } from "@/services/note-templates";
import type { Page } from "@/services/pos";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn(), dismissTo: jest.fn() },
  useFocusEffect: jest.fn(),
}));
jest.mock("@/services/note-templates", () => {
  const list = jest.fn();
  return {
    noteTemplatesAvailable: true,
    noteTemplates: { list },
    watchNoteTemplates: (outlet: string, kind: string, onItems: (items: unknown) => void, onError: (error: unknown) => void) => {
      let subscribed = true;
      void Promise.resolve(list(outlet, kind)).then(
        (items) => { if (subscribed) onItems(items); },
        (error) => { if (subscribed) onError(error); },
      );
      return () => { subscribed = false; };
    },
  };
});

type P = { id: string };
const page = (ids: string[], p: number, totalPages: number, total = ids.length): Page<P> =>
  ({ data: ids.map((id) => ({ id })), meta: { page: p, totalPages, total, limit: 2 } }) as never;
const keyOf = (i: P) => i.id;

describe("usePagedList", () => {
  let wrapper: ReturnType<typeof createQueryWrapper>["wrapper"];
  beforeEach(() => { ({ wrapper } = createQueryWrapper()); });

  it("memuat halaman pertama, memuat berikutnya, berhenti di akhir", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const load = jest.fn(async (n: number) => {
      await gate; // tanpa ini halaman 1 bisa selesai sebelum status loading sempat diperiksa
      return n === 1 ? page(["a", "b"], 1, 2, 3) : page(["c"], 2, 2, 3);
    });
    const { result } = await renderHook(() => usePagedList(["t"], load, keyOf), { wrapper });
    expect(result.current.loading).toBe(true);
    await act(async () => { release(); });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items.map(keyOf)).toEqual(["a", "b"]);
    expect(result.current.hasNext).toBe(true);
    expect(result.current.total).toBe(3);
    await act(async () => { result.current.loadMore(); });
    await waitFor(() => expect(result.current.items.map(keyOf)).toEqual(["a", "b", "c"]));
    expect(result.current.hasNext).toBe(false);
    expect(load).toHaveBeenLastCalledWith(2);
  });

  it("refresh memuat ulang dari halaman 1 tanpa duplikat", async () => {
    const load = jest.fn(async () => page(["a"], 1, 1));
    const { result } = await renderHook(() => usePagedList(["t"], load, keyOf), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { result.current.refresh(); });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(result.current.items).toHaveLength(1);
  });

  it("error diisi pesan, retry memulihkan", async () => {
    const load = jest.fn()
      .mockRejectedValueOnce(new Error("Jaringan putus"))
      .mockResolvedValue(page(["a"], 1, 1));
    const { result } = await renderHook(() => usePagedList(["t"], load, keyOf), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Jaringan putus");
    expect(result.current.loading).toBe(false);
    await act(async () => { result.current.retry(); });
    await waitFor(() => expect(result.current.items.map(keyOf)).toEqual(["a"]));
    expect(result.current.error).toBe("");
  });

  it("error non-Error memakai pesan bawaan", async () => {
    const load = jest.fn().mockRejectedValue("x");
    const { result } = await renderHook(() => usePagedList(["t"], load, keyOf), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Gagal memuat data.");
  });

  it("load baru mengosongkan daftar lama", async () => {
    const l1 = jest.fn(async () => page(["a"], 1, 1));
    // Ditahan sampai dilepas, supaya keadaan "masih memuat" bisa diperiksa tanpa berlomba dengan pemuatan.
    let release!: () => void;
    const l2 = jest.fn(() => new Promise<ReturnType<typeof page>>((resolve) => { release = () => resolve(page(["z"], 1, 1)); }));
    const { result, rerender } = await renderHook(
      ({ l, k }: { l: typeof l1; k: string }) => usePagedList([k], l, keyOf),
      { initialProps: { l: l1, k: "one" }, wrapper },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    await rerender({ l: l2, k: "two" });
    expect(result.current.items).toEqual([]);
    expect(result.current.loading).toBe(true);
    await act(async () => release());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items.map(keyOf)).toEqual(["z"]);
  });
});

describe("useApiQuery", () => {
  let wrapper: ReturnType<typeof createQueryWrapper>["wrapper"];
  beforeEach(() => { ({ wrapper } = createQueryWrapper()); });

  it("mengembalikan value setelah load selesai", async () => {
    const load = jest.fn(async () => 42);
    const { result } = await renderHook(() => useApiQuery(["a"], load), { wrapper });
    await waitFor(() => expect(result.current.value).toBe(42));
    expect(result.current.error).toBeUndefined();
  });

  it("error ditangkap dan retry memuat ulang", async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error("gagal")).mockResolvedValue("ok");
    const { result } = await renderHook(() => useApiQuery(["b"], load), { wrapper });
    await waitFor(() => expect(result.current.error).toBe("gagal"));
    await act(async () => { result.current.retry(); });
    await waitFor(() => expect(result.current.value).toBe("ok"));
    expect(result.current.error).toBeUndefined();
  });

  it("pesan bawaan untuk error non-Error", async () => {
    const load = jest.fn().mockRejectedValue("x");
    const { result } = await renderHook(() => useApiQuery(["c"], load), { wrapper });
    await waitFor(() => expect(result.current.error).toBe("Silakan coba lagi."));
  });

  it("enabled=false tidak memuat dan tidak berstatus loading", async () => {
    const load = jest.fn(async () => 1);
    const { result } = await renderHook(() => useApiQuery(["d"], load, { enabled: false }), { wrapper });
    expect(load).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.value).toBeUndefined();
  });

  it("kunci baru memuat data baru tanpa menampilkan data kunci lama", async () => {
    let release: (() => void) | undefined;
    const { result, rerender } = await renderHook(
      ({ k }: { k: string }) => useApiQuery([k], () => k === "satu" ? Promise.resolve(k)
        : new Promise<string>((resolve) => { release = () => resolve(k); }), {}),
      { initialProps: { k: "satu" }, wrapper },
    );
    await waitFor(() => expect(result.current.value).toBe("satu"));
    await rerender({ k: "dua" });
    expect(result.current.value).toBeUndefined();
    await act(async () => release?.());
    await waitFor(() => expect(result.current.value).toBe("dua"));
  });
});

describe("useStepNav", () => {
  beforeEach(() => { jest.clearAllMocks(); useOnboarding.setState({ returnToReview: false }); });

  it("next mendorong rute langkah berikutnya", async () => {
    const { result } = await renderHook(() => useStepNav());
    expect(result.current.fromReview).toBe(false);
    result.current.next(3);
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

  it("dari review: kembali ke ringkasan dan menurunkan flag", async () => {
    useOnboarding.setState({ returnToReview: true });
    const { result } = await renderHook(() => useStepNav());
    expect(result.current.fromReview).toBe(true);
    await act(async () => { result.current.next(3); });
    expect(router.dismissTo).toHaveBeenCalledWith("/onboarding/review");
    expect(router.push).not.toHaveBeenCalled();
    expect(useOnboarding.getState().returnToReview).toBe(false);
  });
});

describe("useNoteTemplates", () => {
  const list = noteTemplates.list as jest.Mock;
  let wrapper: ReturnType<typeof createQueryWrapper>["wrapper"];
  // useFocusEffect dijalankan seperti useEffect agar efek fokus tereksekusi.
  beforeEach(() => {
    jest.clearAllMocks();
    ({ wrapper } = createQueryWrapper());
    const React = require("react");
    (useFocusEffect as jest.Mock).mockImplementation((cb: () => void | (() => void)) => React.useEffect(cb, [cb]));
  });

  it("memuat template saat fokus", async () => {
    list.mockResolvedValue([{ id: "1", text: "Tanpa gula" }]);
    const { result } = await renderHook(() => useNoteTemplates("o1", "ORDER"), { wrapper });
    await waitFor(() => expect(result.current.items).toEqual([{ id: "1", text: "Tanpa gula" }]));
    expect(list).toHaveBeenCalledWith("o1", "ORDER");
    expect(result.current.loading).toBe(false);
  });

  it("tanpa outletId tidak memuat", async () => {
    const { result } = await renderHook(() => useNoteTemplates(undefined, "ITEM"), { wrapper });
    expect(list).not.toHaveBeenCalled();
    expect(result.current.items).toEqual([]);
  });

  it("error mengisi pesan dan reload memuat ulang", async () => {
    list.mockRejectedValueOnce(new Error("x")).mockResolvedValue([]);
    const { result } = await renderHook(() => useNoteTemplates("o1", "ITEM"), { wrapper });
    await waitFor(() => expect(result.current.error).toBeTruthy());
    await act(async () => { result.current.reload(); });
    await waitFor(() => expect(result.current.error).toBe(""));
    expect(list).toHaveBeenCalledTimes(2);
  });
});
