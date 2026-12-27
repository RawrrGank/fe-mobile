import { useQueries } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { AppText, BottomSheet, Button, EmptyState, Notice, SheetOption } from "@/components/ui";
import { colors } from "@/theme";
import { errorMessage } from "@/lib/errors";
import { pos } from "@/services/pos";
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
  const [confirming, setConfirming] = useState(false);
  const sources = outlets.filter((outlet) => outlet.id !== target.id);
  // Server mengosongkan katalog tujuan lebih dulu, jadi sumber tanpa produk aktif akan menghapus semuanya.
  const all = [...sources, target];
  const counts = useQueries({
    queries: all.map((outlet) => ({
      queryKey: ["products", "active-count", outlet.id],
      queryFn: async () => (await pos.products({ outletId: outlet.id, active: true, page: 1, size: 1 })).meta.total,
      staleTime: 0,
    })),
  });
  const countOf = (id: string) => counts[all.findIndex((outlet) => outlet.id === id)];
  const failed = counts.some((query) => query.isError && !query.isFetching);
  const source = sources.find((outlet) => outlet.id === sourceId && !!countOf(outlet.id).data);

  const copy = async () => {
    if (!source || locked.current) return;
    locked.current = true;
    setBusy(true);
    setConfirming(false);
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
      <AppText variant="caption">Outlet sumber</AppText>
      {sources.length ? sources.map((outlet) => {
        const { data, isError } = countOf(outlet.id);
        const amount = data != null ? `${data} produk aktif` : isError ? "jumlah produk gagal dimuat" : "menghitung produk…";
        return (
          <SheetOption key={outlet.id} label={`${outlet.name}${outlet.status === "INACTIVE" ? " (Nonaktif)" : ""} · ${amount}`}
            selected={outlet.id === source?.id} disabled={busy || !data}
            onPress={() => { setSourceId(outlet.id); setConfirming(false); }} />
        );
      }) : <EmptyState title="Outlet belum tersedia" />}
      {failed ? <Button title="Hitung ulang produk" variant="link" onPress={() => { for (const query of counts) if (query.isError) void query.refetch(); }} /> : null}
      <Notice tone="warn" title="Katalog tujuan akan diganti">
        Produk tujuan yang pernah terjual akan dinonaktifkan dan riwayatnya tetap tersimpan. Produk tanpa riwayat akan dihapus. Foto produk dari outlet sumber tidak ikut disalin.
      </Notice>
      {error ? <Notice tone="err">{error}</Notice> : null}
      {tried && !source ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Pilih outlet sumber dulu.</AppText> : null}
      {confirming && source ? (
        <>
          <AppText variant="bodyStrong" accessibilityRole="alert">
            {`Ganti ${countOf(target.id).data ?? "semua"} produk aktif di ${target.name} dengan ${countOf(source.id).data} produk dari ${source.name}? Ini tidak bisa dibatalkan.`}
          </AppText>
          <Button title="Ya, ganti katalog" variant="danger" loading={busy} onPress={() => void copy()} testID="btn-copy-confirm" />
          <Button title="Batal" variant="outline" onPress={() => setConfirming(false)} />
        </>
      ) : (
        <Button title="Ganti katalog tujuan" variant="danger" loading={busy} onPress={() => { setTried(true); setConfirming(!!source); }} />
      )}
    </BottomSheet>
  );
}
