import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Icon } from "@/components/ui";
import { colors, radius } from "@/theme";

import { CpmScanOverlay } from "./cpm-scan-overlay";

export function CpmScan({ detected, onScan, frameSize }: {
  detected: boolean;
  onScan: (value: string) => void;
  frameSize?: { width: number; height: number };
}) {
  const [permission, request] = useCameraPermissions();
  // Dimulai dari detected: kamera yang terpasang ulang (iPad diputar) tidak menimpa QR yang sudah terbaca.
  const scanned = useRef(detected);
  const [torch, setTorch] = useState(false);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  // "Pindai ulang" mengembalikan detected ke false: buka kunci pembacaan.
  useEffect(() => { if (!detected) scanned.current = false; }, [detected]);

  if (!permission) return <AppText>Memeriksa izin kamera…</AppText>;
  if (!permission.granted) return (
    <>
      <AppText>Izinkan kamera untuk memindai QRIS yang ditampilkan pelanggan.</AppText>
      <Button title={permission.canAskAgain ? "Izinkan kamera" : "Buka pengaturan"}
        onPress={() => void (permission.canAskAgain ? request() : Linking.openSettings())} />
    </>
  );

  return (
    // Overlay jadi saudara CameraView: CameraView tidak mendukung children.
    <View style={[styles.box, frameSize]} onLayout={(event) => setFrame(event.nativeEvent.layout)}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch && !detected}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={({ data }) => {
          if (scanned.current || !data.trim() || data.length > 512) return;
          scanned.current = true;
          onScan(data);
        }}
      />
      {frame.width ? <CpmScanOverlay width={frame.width} height={frame.height} detected={detected} /> : null}
      {detected ? null : (
        <Pressable accessibilityRole="button" accessibilityLabel={torch ? "Matikan senter" : "Nyalakan senter"}
          accessibilityState={{ selected: torch }} onPress={() => setTorch((on) => !on)}
          style={[styles.torch, torch && { backgroundColor: colors.teal }]}>
          <Icon name="torch" size={22} color={torch ? colors.ink : colors.white} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: "100%", maxWidth: 420, aspectRatio: 3 / 4, alignSelf: "center", overflow: "hidden", borderRadius: radius.xl, backgroundColor: colors.cameraBg },
  torch: { position: "absolute", top: 12, right: 12, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.scrimStrong },
});
