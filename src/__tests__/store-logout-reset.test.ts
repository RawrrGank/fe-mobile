import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import * as SecureStore from "expo-secure-store";

import { queryClient } from "@/lib/query-client";
import { useActiveQr } from "@/store/active-qr-store";
import { useAppLock } from "@/store/app-lock-store";
import { useCart } from "@/store/cart-store";
import { useFormDraft } from "@/store/form-draft-store";
import { useInAppBanner, showBanner } from "@/store/in-app-banner-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useCategoryPick, useOnboarding } from "@/store/onboarding-store";
import { useOutletStore } from "@/store/outlet-store";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { setPosActive, usePos } from "@/store/pos-store";
import { restoreSession, useAuthStore } from "@/store/session-store";
import { auth } from "@/services/auth";
import { ApiError } from "@/services/http";

jest.mock("@/services/auth", () => ({ auth: { refresh: jest.fn(), me: jest.fn() } }));

/** Harus kembali ke awal saat logout. */
const accountStores = [useCart, useOutletStore, useOnboarding, useActiveQr, usePaymentVoice, usePos, useMerchantStatus, useCategoryPick, useInAppBanner, useFormDraft, useAppLock];
/** Sengaja bertahan: penanda perangkat, idempotensi CPM; token dihapus lewat session-storage/clearSecureData. */
const keptPersisted = ["device-store.ts", "ui-store.ts", "cpm-attempt-store.ts", "session-store.ts"];
const accountPersisted = ["active-qr-store.ts", "app-lock-store.ts", "cart-store.ts", "form-draft-store.ts", "onboarding-store.ts", "outlet-store.ts", "payment-voice-store.ts"];

const snapshot = () => accountStores.map((store) => JSON.parse(JSON.stringify(store.getState())));

it("setiap store persist sudah diklasifikasikan untuk logout", () => {
  const dir = join(__dirname, "../store");
  const persisted = readdirSync(dir).filter((file) => readFileSync(join(dir, file), "utf8").includes("persist("));
  expect(persisted.sort()).toEqual([...accountPersisted, ...keptPersisted].sort());
});

/** Isi setiap store akun agar berbeda dari keadaan awal. */
function fillAccountData() {
  useCart.getState().add({ productId: "p1", name: "Kopi", price: 1000 });
  useOutletStore.getState().select("o1");
  useOnboarding.getState().set({ email: "a@b.c" });
  useActiveQr.getState().setDraft({ amount: "1000" });
  usePaymentVoice.setState({ enabled: true });
  setPosActive(true);
  useMerchantStatus.setState({ status: "SUSPENDED", businessName: "X" });
  useCategoryPick.getState().pick({ code: "c", mcc: "m", name: "n" });
  useAppLock.setState({ record: { owner: "a@b.c", salt: "s", hash: "h", failed: 0, biometric: true }, locked: false });
  showBanner({ title: "Pembayaran" });
  useFormDraft.getState().setOutlet({ name: "Kemang", qrisName: "", address: "", city: "", coordinates: "", accountId: "" });
}

it("setiap data akun kembali ke awal setelah logout", async () => {
  const initial = snapshot();
  await useAuthStore.getState().login({ fullName: "A", email: "a@b.c" });
  fillAccountData();
  snapshot().forEach((state, index) => expect(state).not.toEqual(initial[index]));

  await useAuthStore.getState().logout();

  expect(snapshot()).toEqual(initial);
});

it.each([
  ["server menolak sesi", () => (auth.refresh as jest.Mock).mockRejectedValue(new ApiError(401, "x"))],
  ["akun nonaktif", () => {
    (auth.refresh as jest.Mock).mockResolvedValue({ accessToken: "a", refreshToken: "r", tokenType: "Bearer", expiresIn: 900 });
    (auth.me as jest.Mock).mockResolvedValue({ id: "u1", role: "OWNER", name: "A", isActive: false });
  }],
])("restore yang ditolak (%s) mengembalikan setiap data akun ke awal", async (_name, arrange) => {
  const initial = snapshot();
  useAuthStore.setState({ token: { accessToken: "", refreshToken: "r0", tokenType: "Bearer", expiresIn: 0 }, user: null });
  fillAccountData();
  queryClient.setQueryData(["home", null], { x: 1 });
  arrange();

  await restoreSession();

  expect(useAuthStore.getState().token).toBeNull();
  expect(snapshot()).toEqual(initial);
  expect(queryClient.getQueryData(["home", null])).toBeUndefined();
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("onboarding-draft");
});
