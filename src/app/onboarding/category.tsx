import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { AppText, Button, EmptyState, Icon, OptionCard, Screen, ScreenTitle } from "@/components/ui";
import { useCategories } from "@/hooks/use-reference";
import { useCategoryPick } from "@/store/onboarding-store";
import { colors, fonts, radius } from "@/theme";

/** Prototype `onb-kat`: search + list, matching text highlighted in lime, MCC under the name. */
export default function CategoryPicker() {
  const { selected } = useLocalSearchParams<{ selected?: string }>();
  const pick = useCategoryPick((s) => s.pick);
  const [q, setQ] = useState("");

  const { value, error, loading, retry } = useCategories();
  const categories = value ?? [];
  const query = q.trim().toLowerCase();
  const items = categories.filter((c) => c.name.toLowerCase().includes(query));

  return (
    <Screen back>
      <ScreenTitle title="Pilih kategori toko/usaha" />
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Cari kategori"
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="Cari kategori"
          style={styles.input}
        />
        {q ? (
          <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityLabel="Hapus pencarian">
            <Icon name="x" size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {items.length ? (
        items.map((c) => (
          <OptionCard
            key={c.code}
            selected={c.code === selected}
            titleNode={<Highlight text={c.name} query={query} />}
            description={c.mcc}
            onPress={() => {
              pick(c);
              router.back();
            }}
          />
        ))
      ) : (
        error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
          : loading ? <ActivityIndicator style={{ marginTop: 24 }} />
          : <EmptyState title="Kategori tidak ditemukan" subtitle='Coba kata lain, misalnya "makanan" atau "toko".' />
      )}
    </Screen>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const style = { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 };
  const i = query ? text.toLowerCase().indexOf(query) : -1;
  if (i < 0) return <AppText style={style}>{text.toUpperCase()}</AppText>;
  return (
    <AppText style={style}>
      {text.slice(0, i).toUpperCase()}
      <AppText style={[style, { backgroundColor: colors.lime }]}>{text.slice(i, i + query.length).toUpperCase()}</AppText>
      {text.slice(i + query.length).toUpperCase()}
    </AppText>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    height: "100%",
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
});
