import { View } from "react-native";

import { AppText } from "../atoms/app-text";
import { Icon } from "../atoms/icon";
import { passwordRules } from "@/lib/validation";
import { colors } from "@/theme";

/** Live checklist under the password field (prototype `.rules`). */
export function PasswordRules({ value }: { value: string }) {
  return (
    <View style={{ gap: 4, marginTop: -4 }} accessibilityLabel="Syarat password">
      {passwordRules(value).map((r) => (
        <View key={r.label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              borderWidth: 1.5,
              borderColor: r.ok ? colors.success : "#9FB6B3",
              backgroundColor: r.ok ? colors.success : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {r.ok ? <Icon name="check" size={10} color={colors.white} strokeWidth={3} /> : null}
          </View>
          <AppText variant="caption" color={r.ok ? colors.success : colors.muted}>
            {r.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
