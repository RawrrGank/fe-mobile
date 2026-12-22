import { useOutletStore } from "@/store/outlet-store";

import { useOutlets } from "./use-outlets";

export function useOutletFilter() {
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const selectOutlet = useOutletStore((state) => state.select);
  const { value: outlets, error, retry } = useOutlets();
  const outlet = outlets?.find((item) => item.id === outletId);
  const outletName = outletId ? outlet?.name ?? "Outlet terpilih" : "Semua outlet";

  return { outletId, selectOutlet, outlets, outlet, outletName, error, retry };
}
