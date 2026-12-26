import { ActivityIndicator } from "react-native";

import { AppText, Button, EmptyState, FilterDropdown } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { cartTotals, useCart } from "@/store/cart-store";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

/** Outlet of Mode Kasir: fixed for a cashier, chosen for an owner (auto when there is only one). */
export function useKasirOutlet() {
  const user = useAuthStore((state) => state.user);
  const cashier = isCashier(user);
  const selection = useOutletStore((state) => state.checkoutOutletId);
  const select = useOutletStore((state) => state.selectCheckout);
  const { value: active, error, retry } = useOutlets("ACTIVE", !cashier);
  const outlet = cashier ? user?.outlet : active?.find((item) => item.id === selection) ?? (active?.length === 1 ? active[0] : undefined);
  return { cashier, outlet, active, error, retry, select };
}

/** Outlet pill (design E01/E03). Changing it empties the cart because stock and price follow the outlet. */
export function KasirOutletChip({ state, open, onOpenChange }: {
  state: ReturnType<typeof useKasirOutlet>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { cashier, outlet, active, error, retry, select } = state;
  const cartCount = useCart((s) => cartTotals(s.items).count);
  const name = outlet?.name ?? (cashier ? "Outlet belum dimuat" : "Pilih outlet");

  return (
    <FilterDropdown
      icon="store"
      label={name}
      disabled={cashier}
      testID="btn-kasir-outlet"
      accessibilityLabel={cashier ? undefined : `Outlet ${outlet?.name ?? "belum dipilih"}. Ketuk untuk mengganti outlet`}
      menuLabel="Pilih outlet"
      open={open}
      onOpenChange={onOpenChange}
      value={outlet?.id ?? ""}
      options={(active ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.code}` }))}
      onChange={(id) => {
        if (id === outlet?.id) return;
        useCart.getState().clear();
        select(id);
      }}
      header={cartCount > 0 ? <AppText variant="caption" color={colors.muted}>Mengganti outlet mengosongkan keranjang ({cartCount} item).</AppText> : null}
      footer={error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : !active ? <ActivityIndicator accessibilityLabel="Memuat outlet" /> : null}
    />
  );
}
