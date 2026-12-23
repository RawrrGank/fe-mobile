import { queryClient, queryKeys } from "@/lib/query-client";

describe("query-client", () => {
  it("default: tanpa retry, staleTime 15 detik, refetch saat kembali aktif, mutasi tidak ditunda", () => {
    expect(queryClient.getDefaultOptions()).toEqual({
      queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: true, networkMode: "offlineFirst" },
      mutations: { networkMode: "always" },
    });
  });

  it("queryKeys selalu memuat outlet sehingga cache antar outlet terpisah", () => {
    expect(queryKeys.home("o1")).toEqual(["home", "o1"]);
    expect(queryKeys.revenue(null)).toEqual(["revenue", null]);
    expect(queryKeys.home("o1")).not.toEqual(queryKeys.home("o2"));
    expect(queryKeys.home("o1")).not.toEqual(queryKeys.revenue("o1"));
  });

  it("clear() mengosongkan cache (dipakai saat logout)", () => {
    queryClient.setQueryData(queryKeys.home("o1"), { total: 1 });
    expect(queryClient.getQueryData(queryKeys.home("o1"))).toEqual({ total: 1 });
    queryClient.clear();
    expect(queryClient.getQueryData(queryKeys.home("o1"))).toBeUndefined();
  });
});
