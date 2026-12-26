import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";
import { BottomSheet, SheetOption } from "./sheet";

/**
 * Dropdown field (prototype `.ff select`): label inside the box, "Pilih <label>" placeholder,
 * options open in a bottom sheet. `disabled` gives the grey `.ff.dis` look.
 */
export function SelectField({
  label,
  value,
  options,
  onChange,
  error,
  disabled,
  placeholder,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <View style={{ gap: 4 }}>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        style={[styles.box, !!error && styles.bad, disabled && styles.dis]}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
      >
        <View style={{ flex: 1 }}>
          <AppText style={styles.label} color={colors.muted}>
            {label}
          </AppText>
          <AppText
            numberOfLines={1}
            style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 }}
            color={disabled ? colors.disabledText : current ? colors.text : colors.text}
          >
            {current?.label ?? placeholder ?? `Pilih ${label.toLowerCase()}`}
          </AppText>
        </View>
        <Icon name="down" size={16} color={disabled ? colors.disabledText : colors.ink} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}

      <BottomSheet visible={open} onClose={() => setOpen(false)} title={`Pilih ${label.toLowerCase()}`}>
        <View>
          {options.map((o) => (
            <SheetOption
              key={o.value}
              label={o.label}
              selected={o.value === value}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
  },
  bad: { borderColor: colors.dangerBorder },
  dis: { backgroundColor: colors.surface },
  label: { fontSize: 11, lineHeight: 14, fontFamily: fonts.regular },
});
