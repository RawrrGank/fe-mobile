import { useCallback, useState } from "react";

import { ApiError } from "@/services/http";
import { useOutletStore } from "@/store/outlet-store";

import { useOutlets } from "./use-outlets";

export function useStockOutlet(preferred?: string, enabled = true) {
  const { value: outlets, error, retry } = useOutlets(undefined, enabled);
  const selected = useOutletStore((state) => state.selectedOutletId);
  const select = useOutletStore((state) => state.select);
  const [override, setOverride] = useState<string | null>(null);
  const [rejected, setRejected] = useState<string>();
  const primary = outlets?.find((item) => item.isPrimary) ?? outlets?.[0];
  const requested = override ?? preferred ?? selected;
  const outlet = outlets?.find((item) => item.id === requested && item.id !== rejected) ?? primary;
  const outletId = outlet?.id;

  const choose = (id: string | null) => {
    setRejected(undefined);
    if (preferred) setOverride(id);
    select(id);
  };

  const recover = useCallback((failure: unknown, failedId = outletId) => {
    if (!(failure instanceof ApiError) || failure.code !== "OUTLET_NOT_FOUND" || !failedId ||
        failedId === primary?.id) return false;
    setRejected(failedId);
    if (preferred) setOverride(primary?.id ?? null);
    if (useOutletStore.getState().selectedOutletId === failedId) select(null);
    return true;
  }, [outletId, preferred, primary?.id, select]);

  return { outlets, error, retry, outlet, outletId, choose, recover };
}
