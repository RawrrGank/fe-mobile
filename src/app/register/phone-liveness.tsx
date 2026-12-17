import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Button, Icon, Screen, ScreenTitle } from "@/components/ui";
import { useOnboarding } from "@/store/onboarding-store";
import { colors } from "@/theme";

const mask = (p: string) => `${p.slice(0, 3)}••••${p.slice(-4)}`;
const SCAN_MS = 2200; // same as the prototype

type LiveState = "idle" | "scan" | "done";

/**
 * Prototype `onb-live` — face verification in the phone-mismatch path.
 * idle → "Mulai verifikasi" → scan (2,2 detik) → done. Same as the wireframe, no real camera yet.
 */
export default function PhoneLiveness() {
  const phone = useOnboarding((s) => s.phone);
  const returnToReview = useOnboarding((s) => s.returnToReview);
  const set = useOnboarding((s) => s.set);
  const [state, setState] = useState<LiveState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const start = () => {
    setState("scan");
    // TODO(BE): kamera depan + SDK liveness, lalu cocokkan wajah dengan KTP.
    timer.current = setTimeout(() => setState("done"), SCAN_MS);
  };

  const finish = () => {
    set({ phoneUpdatedDigitally: true, bankAccountChecked: true });
    if (returnToReview) {
      set({ returnToReview: false });
      router.dismissTo("/onboarding/review");
    } else {
      // Prototype: back to step 1 in history, continue at step 2 (email)
      router.dismissTo("/register/account");
      router.push("/register/email");
    }
  };

  return (
    <Screen
      back
      step={1}
      contentStyle={{ alignItems: "center" }}
      footer={
        state === "done" ? (
          <Button title="Lanjut" onPress={finish} testID="btn-next" />
        ) : (
          <Button
            title={state === "scan" ? "Memverifikasi…" : "Mulai verifikasi"}
            disabled={state === "scan"}
            onPress={start}
            testID="btn-start-liveness"
          />
        )
      }
    >
      <View style={{ alignSelf: "stretch" }}>
        <ScreenTitle title="Verifikasi wajah" />
      </View>

      <View style={styles.cam}>
        {state === "done" ? <Icon name="check" size={48} color="#7FE3B8" /> : null}
        <View
          style={[
            styles.oval,
            state === "scan" && { borderColor: colors.teal, borderStyle: "solid" },
            state === "done" && { borderColor: "#7FE3B8", borderStyle: "solid" },
          ]}
        />
      </View>

      <AppText variant="bodyStrong" weight="bold" center>
        {state === "idle" ? "Posisikan wajah di dalam bingkai" : state === "scan" ? "Kedipkan mata perlahan…" : "Simulasi verifikasi selesai"}
      </AppText>
      <AppText variant="small" color={colors.muted} center>
        {state === "done"
          ? `Pendaftaran dapat dilanjutkan dengan +62 ${mask(phone)}. Data rekening tetap memakai nomor yang terdaftar.`
          : "Pastikan cahaya cukup dan wajah tidak tertutup masker atau kacamata hitam."}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cam: {
    width: 240,
    height: 300,
    borderRadius: 28,
    backgroundColor: colors.dark,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  oval: {
    position: "absolute",
    width: 150,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.55)",
  },
});
