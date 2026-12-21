import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Icon } from "@/components/ui";
import { colors, radius } from "@/theme";

type Props = {
  image?: { id: string; url: string };
  onAdd: () => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
};

export function ProductPhotos({ image, onAdd, onRemove, disabled }: Props) {
  return (
    <View style={styles.section}>
      <AppText variant="h2">Foto produk ({image ? 1 : 0}/1)</AppText>
      <AppText variant="caption" color={colors.muted}>Opsional · JPG atau PNG · Maks. 2 MB per foto</AppText>
      {image ? (
        <View style={styles.photo}>
          <Image source={{ uri: image.url }} style={StyleSheet.absoluteFill} contentFit="cover" alt="Foto produk" />
          <Pressable disabled={disabled} onPress={() => onRemove(image.id)} style={styles.remove}
            accessibilityRole="button" accessibilityLabel="Hapus foto produk">
            <Icon name="x" size={16} color={colors.white} />
          </Pressable>
        </View>
      ) : (
        <Button title="Tambah foto" variant="outline" size="sm" icon="cam" disabled={disabled} onPress={onAdd} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  photo: { width: 88, height: 88, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surface },
  remove: {
    position: "absolute", top: 0, right: 0, width: 44, height: 44,
    backgroundColor: colors.overlay, borderBottomLeftRadius: radius.md, alignItems: "center", justifyContent: "center",
  },
});
