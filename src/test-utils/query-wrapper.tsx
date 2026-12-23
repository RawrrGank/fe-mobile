import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { queryClient } from "@/lib/query-client";

/**
 * Pembungkus provider untuk `renderHook`/`render`. Memakai klien aplikasi yang sama (store seperti
 * `useOutletStore.invalidate()` menyentuhnya langsung). Cache dikosongkan setelah pengujian
 * agar data dan timer cache tidak tertinggal.
 */
afterEach(() => queryClient.clear());

export function createQueryWrapper() {
  queryClient.clear();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return { client: queryClient, wrapper };
}
