import { useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { AppText, Icon } from "@/components/ui";
import { MIN_REFERENCE_LENGTH, parsePaymentSearch, type PaymentSearch } from "@/lib/payment-search";
import { paymentSearchEnabled } from "@/services/payments";
import { colors, fonts, radius } from "@/theme";

/** Pencarian transaksi. Baru dijalankan saat dikirim, karena satu pencarian bisa memeriksa banyak halaman. */
export function PaymentSearchBar({ active, onSearch }: { active: boolean; onSearch: (search: PaymentSearch | null) => void }) {
  // Tanpa dukungan server, hanya ID transaksi lengkap yang bisa dicari selain nominal.
  const code = paymentSearchEnabled ? "nomor referensi" : "ID transaksi";
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!text.trim()) return onSearch(null);
    const search = parsePaymentSearch(text);
    if (!search) return setError(`Tulis nominal, atau minimal ${MIN_REFERENCE_LENGTH} karakter ${code}.`);
    setError("");
    onSearch(search);
  };
  const clear = () => {
    setText("");
    setError("");
    if (active) onSearch(null);
  };

  return (
    <View style={{ gap: 4 }}>
      <View style={[styles.box, !!error && { borderColor: colors.dangerBorder }]}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={text}
          onChangeText={(value) => { setText(value); setError(""); }}
          onSubmitEditing={submit}
          placeholder={`Nominal atau ${code}`}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={`Cari nominal atau ${code}`}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          style={styles.input}
          testID="input-search-payment"
        />
        {text || active ? (
          <Pressable onPress={clear} accessibilityRole="button" accessibilityLabel="Hapus pencarian" style={styles.clear} testID="btn-clear-search">
            <Icon name="x" size={16} color={colors.muted} />
          </Pressable>
        ) : null}
        <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Cari transaksi" style={styles.submit} testID="btn-search-payment">
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Cari</AppText>
        </Pressable>
      </View>
      {error ? <AppText variant="caption" color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 14, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, backgroundColor: colors.white },
  input: {
    flex: 1, minHeight: 46, paddingVertical: 0, fontFamily: fonts.regular, fontSize: 14, color: colors.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
  clear: { width: 36, height: 46, alignItems: "center", justifyContent: "center" },
  submit: { minWidth: 48, height: 46, paddingRight: 14, alignItems: "center", justifyContent: "center" },
});
