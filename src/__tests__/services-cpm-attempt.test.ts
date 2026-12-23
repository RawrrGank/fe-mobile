import AsyncStorage from "@react-native-async-storage/async-storage";

import { cpmAttempt } from "@/services/cpm-attempt";
import { apiBaseUrl } from "@/services/http";
import { useAuthStore } from "@/store/session-store";

const attempt = { id: "a1", amount: 5000, outletId: "o1" };

it("menyimpan per pengguna dan hanya menghapus ID yang cocok", async () => {
  await cpmAttempt.save("u1", attempt);
  expect(await cpmAttempt.read("u1")).toEqual(attempt);
  expect(await cpmAttempt.read("u2")).toBeNull();
  await cpmAttempt.clear("u1", "lain");
  expect(await cpmAttempt.read("u1")).toEqual(attempt);
  await cpmAttempt.clear("u1", "a1");
  expect(await cpmAttempt.read("u1")).toBeNull();
});

it("bertahan setelah logout agar ID dipakai ulang", async () => {
  await cpmAttempt.save("u1", attempt);
  await useAuthStore.getState().logout();
  expect(await cpmAttempt.read("u1")).toEqual(attempt);
});

it("memindahkan percobaan dari key lama", async () => {
  const key = `merchant:cpm:${apiBaseUrl}:u3`;
  await AsyncStorage.setItem(key, JSON.stringify(attempt));
  expect(await cpmAttempt.read("u3")).toEqual(attempt);
  expect(await AsyncStorage.getItem(key)).toBeNull();
});

it("gagal menyimpan melempar, jadi pembayaran tidak dikirim", async () => {
  (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error("penuh"));
  await expect(cpmAttempt.save("u4", attempt)).rejects.toThrow("penuh");
  expect(await cpmAttempt.read("u4")).toBeNull();
});
