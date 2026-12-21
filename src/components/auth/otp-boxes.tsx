import { useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, type TextInputInstance, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, fonts, radius } from "@/theme";

type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  editable?: boolean;
};

/** Six digit boxes over one hidden input, so paste and SMS/email autofill still work. */
export function OtpBoxes({ value, onChange, error, editable = true }: Props) {
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable onPress={() => input.current?.focus()} accessible={false}>
      <View style={styles.row}>
        {Array.from({ length: 6 }, (_, i) => {
          const active = focused && i === Math.min(value.length, 5);
          return (
            <View key={i} style={[styles.box, active && styles.active, error && styles.bad]}>
              <AppText style={styles.digit}>{value[i] ?? ""}</AppText>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, 6))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        editable={editable}
        caretHidden
        accessibilityLabel="Kode OTP 6 angka"
        testID="otp-boxes"
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  box: { flex: 1, height: 56, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  active: { borderWidth: 2, borderColor: colors.tealDark },
  bad: { borderWidth: 1.5, borderColor: colors.danger },
  digit: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.ink },
  hidden: { position: "absolute", width: "100%", height: "100%", opacity: 0 },
});
