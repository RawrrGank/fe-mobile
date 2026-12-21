import { useIsFocused } from "expo-router";
import { useCallback } from "react";

import { outlets } from "@/services/outlets";
import { useOutletStore } from "@/store/outlet-store";
import type { OutletStatus } from "@/types";

import { usePaymentRequest } from "./use-payment-request";

export function useOutlets(status?: OutletStatus, enabled = true) {
  const focused = useIsFocused();
  const revision = useOutletStore((state) => state.revision);
  const load = useCallback(() => {
    if (!focused || !enabled || revision !== useOutletStore.getState().revision) return Promise.resolve(undefined);
    return outlets.list(status);
  }, [enabled, focused, revision, status]);
  return usePaymentRequest(load);
}
