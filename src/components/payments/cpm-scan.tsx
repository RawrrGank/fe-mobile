import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef } from "react";
import { Linking, StyleSheet } from "react-native";

import { AppText, Button } from "@/components/ui";

export function CpmScan({ onScan }: { onScan: (value: string) => void }) {
  const [permission, request] = useCameraPermissions();
  const scanned = useRef(false);

  if (!permission) return <AppText>Memeriksa izin kamera…</AppText>;
  if (!permission.granted) return (
    <>
      <AppText>Izinkan kamera untuk memindai QRIS yang ditampilkan pelanggan.</AppText>
      <Button title={permission.canAskAgain ? "Izinkan kamera" : "Buka pengaturan"}
        onPress={() => void (permission.canAskAgain ? request() : Linking.openSettings())} />
    </>
  );

  return (
    <CameraView
      style={styles.camera}
      facing="back"
      barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={({ data }) => {
        if (scanned.current || !data.trim() || data.length > 512) return;
        scanned.current = true;
        onScan(data);
      }}
    />
  );
}

const styles = StyleSheet.create({ camera: { aspectRatio: 1, width: "100%", maxWidth: 420, alignSelf: "center" } });
