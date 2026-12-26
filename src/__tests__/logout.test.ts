import { queryClient, queryKeys } from "@/lib/query-client";
import { useCart } from "@/store/cart-store";
import { useAuthStore } from "@/store/session-store";

describe("logout", () => {
  it("mengosongkan cache TanStack Query, keranjang, dan sesi", async () => {
    await useAuthStore.getState().login({ id: "u1", fullName: "Budi", role: "OWNER" } as never);
    queryClient.setQueryData(queryKeys.home(null), { payments: [] });
    useCart.getState().add({ productId: "p1", name: "Kopi", price: 1000 });

    await useAuthStore.getState().logout();

    expect(queryClient.getQueryData(queryKeys.home(null))).toBeUndefined();
    expect(useCart.getState().items).toEqual([]);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
