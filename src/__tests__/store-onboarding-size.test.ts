import * as SecureStore from "expo-secure-store";

import { useInAppBanner } from "@/store/in-app-banner-store";
import { useOnboarding } from "@/store/onboarding-store";

it("draf yang ditolak SecureStore diberi peringatan, tidak gagal diam-diam", async () => {
  (SecureStore.setItemAsync as jest.Mock).mockRejectedValueOnce(new Error("terlalu besar"));
  useOnboarding.getState().set({ email: "a@b.c" });
  await new Promise((resolve) => setImmediate(resolve));
  expect(useInAppBanner.getState().current).toMatchObject({ title: "Draf belum tersimpan" });
});
