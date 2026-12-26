import { useRef, useState } from "react";
import { Alert } from "react-native";

import { OutletSelect } from "@/components/outlets";
import { AppText, BottomSheet, Button, Notice } from "@/components/ui";
import { colors } from "@/theme";
import { errorMessage } from "@/lib/errors";
import type { Outlet } from "@/types";
import { useCatalogWrites } from "@/hooks/use-mutations";

type Props = {
  target: Outlet;
  outlets: Outlet[];
  onCopied: () => void;
  onClose: () => void;
};

export function CatalogCopySheet({ target, outlets, onCopied, onClose }: Props) {
  const [sourceId, setSourceId] = useState<string | null>(null);
  const { copyCatalog } = useCatalogWrites();
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const sources = outlets.filter((outlet) => outlet.id !== target.id);
  const source = sources.find((outlet) => outlet.id === sourceId);

  const copy = async () => {
    if (!source || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await copyCatalog(source.id, target.id);
      onCopied();
      const bundles = result.bundlesCopied == null ? "" : ` ${result.bundlesCopied} paket disalin dan ${result.bundlesSkipped ?? 0} dilewati.`;
      Alert.alert("Katalog disalin", `${result.productsCopied} produk dan ${result.categoriesCopied} kategori baru di ${target.name}.${bundles}`);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible title="Salin katalog" onClose={() => { if (!locked.current) onClose(); }}>
      <AppText variant="bodyStrong">Outlet tujuan {target.name}</AppText>
      <OutletSelect inline items={sources} value={sourceId} onChange={setSourceId} label="Outlet sumber" disabled={busy} />
      <Notice tone="warn" title="Katalog tujuan akan diganti">
        Produk tujuan yang pernah terjual akan dinonaktifkan dan riwayatnya tetap tersimpan. Produk tanpa riwayat akan dihapus. Foto produk dari outlet sumber tidak ikut disalin.
      </Notice>
      {error ? <Notice tone="err">{error}</Notice> : null}
      {tried && !source ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Pilih outlet sumber dulu.</AppText> : null}
      <Button title="Ganti katalog tujuan" variant="danger" loading={busy} onPress={() => { setTried(true); void copy(); }} />
    </BottomSheet>
  );
}
