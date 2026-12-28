import { queryClient } from "@/lib/query-client";

import { useActiveQr } from "./active-qr-store";
import { useAppLock } from "./app-lock-store";
import { useCart } from "./cart-store";
import { useFormDraft } from "./form-draft-store";
import { hideBanner } from "./in-app-banner-store";
import { useMerchantStatus } from "./merchant-status-store";
import { clearOnboardingDraft, useCategoryPick } from "./onboarding-store";
import { useOutletStore } from "./outlet-store";
import { resetPaymentVoice } from "./payment-voice-store";
import { usePos } from "./pos-status-store";

/**
 * Satu-satunya daftar data akun yang dibuang saat logout (termasuk logout paksa karena 401).
 * Store baru yang menyimpan data akun wajib ditambahkan di sini. Token dan draf di SecureStore dihapus oleh
 * `clearSecureData()`. Penanda perangkat, percobaan CPM, dan PIN aplikasi
 * (terikat ke akun) sengaja dipertahankan.
 */
export function resetAccountData() {
  useMerchantStatus.setState({ status: undefined, businessName: undefined }, true);
  useOutletStore.getState().reset();
  useCart.getState().clear();
  useActiveQr.getState().reset();
  usePos.getState().reset();
  useFormDraft.getState().reset();
  useCategoryPick.setState({ category: null });
  resetPaymentVoice();
  useAppLock.getState().reset();
  clearOnboardingDraft();
  hideBanner();
  // Buang cache server agar data akun sebelumnya tidak tampil untuk pengguna berikutnya.
  queryClient.clear();
}
