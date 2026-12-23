import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import { useActiveQr } from "@/store/active-qr-store";
import { useCart } from "@/store/cart-store";
import { useFormDraft } from "@/store/form-draft-store";
import { useInAppBanner, showBanner } from "@/store/in-app-banner-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useCategoryPick, useOnboarding } from "@/store/onboarding-store";
import { useOutletStore } from "@/store/outlet-store";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { setPosActive, usePos } from "@/store/pos-store";
import { useSession } from "@/store/session-store";

/** Harus kembali ke awal saat logout. */
const accountStores = [useCart, useOutletStore, useOnboarding, useActiveQr, usePaymentVoice, usePos, useMerchantStatus, useCategoryPick, useInAppBanner, useFormDraft];
/** Sengaja bertahan: penanda perangkat, idempotensi CPM; token dihapus lewat session-storage/clearSecureData. */
const keptPersisted = ["device-store.ts", "cpm-attempt-store.ts", "refresh-token-store.ts"];
const accountPersisted = ["active-qr-store.ts", "cart-store.ts", "form-draft-store.ts", "onboarding-store.ts", "outlet-store.ts", "payment-voice-store.ts"];

const snapshot = () => accountStores.map((store) => JSON.parse(JSON.stringify(store.getState())));

it("setiap store persist sudah diklasifikasikan untuk logout", () => {
  const dir = join(__dirname, "../store");
  const persisted = readdirSync(dir).filter((file) => readFileSync(join(dir, file), "utf8").includes("persist("));
  expect(persisted.sort()).toEqual([...accountPersisted, ...keptPersisted].sort());
});

it("setiap data akun kembali ke awal setelah logout", async () => {
  const initial = snapshot();
  await useSession.getState().login({ fullName: "A", email: "a@b.c" });
  useCart.getState().add({ productId: "p1", name: "Kopi", price: 1000 });
  useOutletStore.getState().select("o1");
  useOnboarding.getState().set({ email: "a@b.c" });
  useActiveQr.getState().setDraft({ amount: "1000" });
  usePaymentVoice.setState({ enabled: true });
  setPosActive(true);
  useMerchantStatus.setState({ status: "SUSPENDED", businessName: "X" });
  useCategoryPick.getState().pick({ code: "c", mcc: "m", name: "n" });
  showBanner({ title: "Pembayaran" });
  useFormDraft.getState().setOutlet({ name: "Kemang", qrisName: "", address: "", city: "", coordinates: "", accountId: "" });
  snapshot().forEach((state, index) => expect(state).not.toEqual(initial[index]));

  await useSession.getState().logout();

  expect(snapshot()).toEqual(initial);
});
