import { router } from "expo-router";
import { useState } from "react";
import { Pressable } from "react-native";

import { Button, Icon, Screen, ScreenTitle, TextField } from "@/components/ui";
import { useStepNav } from "@/hooks/use-step-nav";
import { isEmail } from "@/lib/validation";
import { startMockRegistrationOtp } from "@/mocks/auth";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors } from "@/theme";

/** Step 2 — prototype `onb-email`. */
export default function EmailStep() {
  const stored = useOnboarding((s) => s.email);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();
  const [email, setEmail] = useState(stored);
  const [error, setError] = useState<string>();

  const submit = () => {
    if (!isEmail(email)) return setError("Format email belum benar");
    const normalized = email.trim().toLowerCase();
    if (!useMock && !fromReview) {
      if (normalized === stored && useOnboarding.getState().passwordSet) {
        router.push("/register/otp");
      } else {
        set({ email: normalized, passwordSet: false, registrationVerified: false });
        router.push("/register/password");
      }
      return;
    }
    if (useMock && !fromReview) startMockRegistrationOtp(normalized);
    set({ email: normalized });
    next(3);
  };

  return (
    <Screen back step={2} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} disabled={!email} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Masukin email" subtitle="Email akan digunakan untuk user login ke halaman wondr merchant" />
      <TextField
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError(undefined);
        }}
        error={error}
        placeholder="nama@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        right={
          email ? (
            <Pressable onPress={() => setEmail("")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Hapus email">
              <Icon name="x" size={16} color={colors.muted} />
            </Pressable>
          ) : null
        }
      />
    </Screen>
  );
}
