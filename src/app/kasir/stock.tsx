import { Redirect, router, useLocalSearchParams } from "expo-router";

import { CashierStock } from "@/components/pos";
import { isCashier, useAuthStore } from "@/store/session-store";

export default function CashierStockRoute() {
  const user = useAuthStore((state) => state.user);
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  if (!isCashier(user) || !user?.outlet) return <Redirect href="/kasir" />;

  return <CashierStock key={productId ?? "catalog"} outlet={user.outlet} productId={productId}
    onBack={() => router.canGoBack() ? router.back() : router.replace("/kasir")}
    onProduct={(id) => router.push({ pathname: "/kasir/stock", params: { productId: id } })} />;
}
