import { useEffect, useState } from "react";
import { AppState, Keyboard, Modal, Platform, StyleSheet, View } from "react-native";
import { FullWindowOverlay } from "react-native-screens";

import { LoadingView } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { secureStoreAvailable } from "@/lib/secure-storage";
import { finishVerification, LOCK_AFTER_MS, useAppLock } from "@/store/app-lock-store";
import { showBanner } from "@/store/in-app-banner-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

import { PinCheck } from "./pin-check";
import { PinSetup } from "./pin-setup";

/**
 * Kunci aplikasi untuk OWNER yang sudah punya akses merchant. Menutupi layar tanpa melepasnya, jadi isian form
 * dan tujuan push tetap ada setelah dibuka. CASHIER tidak dikunci karena perangkatnya dipakai bergantian.
 */
export function AppLock() {
  const user = useAuthStore((s) => s.user);
  const owner = secureStoreAvailable && user && !isCashier(user) && user.merchantAccess !== false ? user.id ?? user.email : undefined;
  const hasPin = useAppLock((s) => !!s.record && s.record.owner === owner);
  const locked = useAppLock((s) => s.locked);
  const changing = useAppLock((s) => s.changing);
  const request = useAppLock((s) => s.request);
  const logout = useLogout();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let since: number | undefined;
    const subscription = AppState.addEventListener("change", (state) => {
      // `inactive` diabaikan: dialog Face ID dan Pusat Kontrol iOS juga memicunya.
      if (state === "background") since ??= Date.now();
      if (state !== "active" || since === undefined) return;
      const away = Date.now() - since;
      since = undefined;
      // Selisih negatif berarti jam HP dimundurkan.
      if (away < 0 || away > LOCK_AFTER_MS) useAppLock.getState().lock();
    });
    return () => subscription.remove();
  }, []);

  const mode = !owner ? undefined : !hasPin ? "setup" : locked ? "unlock" : changing ? "change" : request ? "verify" : undefined;
  useEffect(() => { if (mode) Keyboard.dismiss(); }, [mode]);

  if (!owner || !mode) return null;

  const leave = async (blocked: boolean, forgetPin: boolean) => {
    setLeaving(true);
    await logout(false, true);
    // Setelah sesi hilang, bukan sebelumnya: tanpa PIN, sesi yang masih ada akan menawarkan PIN baru tanpa password.
    if (forgetPin && !useAuthStore.getState().user) useAppLock.getState().forget();
    setLeaving(false);
    if (blocked) showBanner({ title: "PIN salah 5 kali", message: "Masuk lagi untuk membuat PIN baru.", tone: "warning" });
  };
  const exit = () => void leave(false, false);
  const exitWithoutPin = (blocked: boolean) => void leave(blocked, true);

  const content = (
    <View style={styles.cover} testID={`app-lock-${mode}`} accessibilityViewIsModal>
      {leaving ? <LoadingView />
        : mode === "setup" ? <PinSetup key="setup" owner={owner} onLogout={exit} />
        : mode === "change" ? <PinSetup key="change" owner={owner} onLogout={exit} onCancel={() => useAppLock.setState({ changing: false })} />
        : mode === "unlock" ? (
          <PinCheck key="unlock" title="Masukkan PIN" subtitle="Aplikasi terkunci untuk menjaga data usahamu."
            onPass={() => useAppLock.getState().unlock()} onLogout={exitWithoutPin} />
        ) : (
          <PinCheck key="verify" title="Verifikasi pemilik" subtitle={request?.reason ?? ""}
            onPass={() => finishVerification(true)} onCancel={() => finishVerification(false)} onLogout={exitWithoutPin} />
        )}
    </View>
  );

  // Keduanya harus menutupi sheet yang sedang terbuka: overlay jendela di iOS, Modal terakhir di Android.
  if (Platform.OS === "ios") return <FullWindowOverlay>{content}</FullWindowOverlay>;
  return (
    <Modal visible animationType="none" statusBarTranslucent
      onRequestClose={() => {
        if (mode === "verify") finishVerification(false);
        if (mode === "change") useAppLock.setState({ changing: false });
      }}>
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
});
