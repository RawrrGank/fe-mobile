import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { CpmScan } from "./cpm-scan";
import { useScanSideBySide } from "./ipad-qr-layout";

/**
 * Susunan layar pindai: di HP ke bawah (ringkasan, kamera, konfirmasi);
 * di layar lebar mendatar ringkasan dan konfirmasi pindah ke samping kamera.
 */
export function CpmScanLayout({ info, confirm, camera, detected, onScan }: {
  info: ReactNode;
  confirm: ReactNode;
  camera: boolean;
  detected: boolean;
  onScan: (value: string) => void;
}) {
  const frame = useScanSideBySide();
  const scanner = camera ? <CpmScan detected={detected} onScan={onScan} frameSize={frame} /> : null;

  if (!frame) return <>{info}{scanner}{confirm}</>;

  return (
    <View style={styles.row}>
      <View style={styles.side}>{info}{confirm}</View>
      {scanner}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 20 },
  side: { flex: 1, gap: 14 },
});
