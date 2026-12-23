import { useIsFocused } from "expo-router";

import { queryKeys } from "@/lib/query-client";
import { outlets } from "@/services/outlets";
import type { OutletStatus } from "@/types";

import { useApiQuery } from "./use-api-query";

/** Daftar outlet (TanStack Query). Hanya aktif saat layar fokus; `useOutletStore.invalidate()` memuat ulang. */
export function useOutlets(status?: OutletStatus, enabled = true) {
  const focused = useIsFocused();
  return useApiQuery(queryKeys.outlets(status), () => outlets.list(status), { enabled: enabled && focused, staleTime: 0 });
}
