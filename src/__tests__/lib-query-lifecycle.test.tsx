import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager, QueryObserver } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import { queryClient } from "@/lib/query-client";
import { useQueryLifecycle } from "@/lib/query-lifecycle";

afterEach(() => queryClient.clear());

it("kembali aktif memuat ulang query yang basi, dan status jaringan diteruskan", async () => {
  const listen = jest.spyOn(AppState, "addEventListener");
  await renderHook(() => useQueryLifecycle());
  const change = listen.mock.calls.find(([type]) => type === "change")![1];
  queryClient.mount();

  const queryFn = jest.fn(async () => 1);
  const unsubscribe = new QueryObserver(queryClient, { queryKey: ["uji"], queryFn, staleTime: 0 }).subscribe(() => undefined);
  await new Promise((resolve) => setImmediate(resolve));
  change("background");
  change("active");
  await new Promise((resolve) => setImmediate(resolve));
  expect(queryFn).toHaveBeenCalledTimes(2);

  const network = (NetInfo.addEventListener as jest.Mock).mock.calls.at(-1)![0];
  network({ isConnected: false });
  expect(onlineManager.isOnline()).toBe(false);
  network({ isConnected: null });
  expect(onlineManager.isOnline()).toBe(true);

  unsubscribe();
  queryClient.unmount();
  focusManager.setFocused(undefined);
});
