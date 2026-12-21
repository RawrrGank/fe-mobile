import { useState, type ReactNode, type Ref } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "../atoms/app-text";
import { Icon } from "../atoms/icon";

export type TextFieldProps = Omit<TextInputProps, "style"> & {
  label: string;
  error?: string;
  hint?: string;
  prefix?: ReactNode;
  right?: ReactNode;
  disabled?: boolean;
  /** shows an eye button that toggles secureTextEntry */
  password?: boolean;
  counter?: boolean;
  /** ref to the inner input, e.g. to move focus on "Berikutnya" */
  inputRef?: Ref<TextInputInstance>;
};

/** Field with the label inside the box (prototype `.ff`). */
export function TextField({ label, error, hint, prefix, right, disabled, password, counter, inputRef, ...input }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const length = typeof input.value === "string" ? input.value.length : 0;

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.box,
          focused && styles.focused,
          !!error && styles.bad,
          disabled && styles.disabled,
        ]}
      >
        <AppText color={colors.muted} style={styles.label}>
          {label}
        </AppText>
        <View style={styles.row}>
          {prefix}
          <TextInput
            ref={inputRef}
            placeholderTextColor={colors.placeholder}
            editable={!disabled}
            secureTextEntry={password ? hidden : input.secureTextEntry}
            accessibilityLabel={label}
            {...input}
            onFocus={(e) => {
              setFocused(true);
              input.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              input.onBlur?.(e);
            }}
            style={[styles.input, disabled && { color: colors.disabledText }]}
          />
          {password ? (
            <Pressable
              hitSlop={10}
              onPress={() => setHidden((h) => !h)}
              accessibilityRole="button"
              accessibilityLabel={hidden ? "Tampilkan password" : "Sembunyikan password"}
            >
              <Icon name={hidden ? "eye" : "eyeoff"} size={18} color={colors.muted} />
            </Pressable>
          ) : null}
          {right}
        </View>
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText style={{ fontSize: 11.5, lineHeight: 16 }} color={colors.muted}>
          {hint}
        </AppText>
      ) : null}
      {counter && input.maxLength ? (
        <AppText variant="caption" color={colors.muted} style={{ textAlign: "right", marginTop: -2 }}>
          {length}/{input.maxLength}
        </AppText>
      ) : null}
    </View>
  );
}

/** "+62 ▾" prefix used for phone numbers (prototype `.cc`). */
export function PhonePrefix() {
  return (
    <View style={styles.cc}>
      <View style={styles.flag}>
        <View style={{ flex: 1, backgroundColor: "#D7262D" }} />
        <View style={{ flex: 1, backgroundColor: colors.white }} />
      </View>
      <AppText color={colors.muted}>+62</AppText>
      <Icon name="down" size={14} color={colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, width: "100%" },
  box: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 6,
    backgroundColor: colors.white,
    justifyContent: "center",
  },
  focused: { borderColor: colors.teal, borderWidth: 2, paddingHorizontal: 11, paddingTop: 6, paddingBottom: 5 },
  bad: { borderColor: colors.dangerBorder },
  disabled: { backgroundColor: "#F3F6F6" },
  label: { fontSize: 11, lineHeight: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 3,
    minHeight: 28,
    // web preview only: the box border already shows focus
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
  cc: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: colors.borderSoft,
  },
  flag: { width: 16, height: 11, borderRadius: 2, overflow: "hidden", borderWidth: 1, borderColor: colors.borderSoft },
});
