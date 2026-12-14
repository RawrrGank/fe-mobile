import { useState } from "react";
import { Platform, StyleSheet, TextInput } from "react-native";

import { colors, fonts } from "@/theme";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
};

export function OtpInput({ value, onChange }: OtpInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      maxLength={6}
      autoFocus
      accessibilityLabel="Kode OTP 6 digit"
      testID="otp-input"
      style={[styles.otp, focused && { borderBottomColor: colors.teal }]}
    />
  );
}

const styles = StyleSheet.create({
  otp: {
    width: "100%",
    height: 64,
    textAlign: "center",
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: 22,
    paddingLeft: 22,
    color: colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderSoft,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
});
