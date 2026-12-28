import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler } from "react-native";

import { CpmConfirm, CpmSummary } from "@/components/payments/cpm-confirm";
import { CpmScan } from "@/components/payments/cpm-scan";
import { iPadQrColumn } from "@/components/payments/ipad-qr-layout";
import { Button, Screen } from "@/components/ui";
import { useMock } from "@/services/http";

/** Kamera dan konfirmasi untuk membayar keranjang dengan QR pelanggan. Isi QR hanya ada di memori layar ini. */
export function CartScan({ outletName, total, busy, onConfirm, onClose }: {
  outletName: string;
  total: number;
  busy: boolean;
  onConfirm: (qrContent: string) => void;
  onClose: () => void;
}) {
  const [qrContent, setQrContent] = useState("");

  // Back menutup kamera lebih dulu, dan terkunci selama pembayaran diproses.
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) onClose();
      return true;
    });
    return () => listener.remove();
  }, [busy, onClose]);

  return (
    <Screen title="Pindai QR pelanggan" back={busy ? undefined : onClose} contentStyle={iPadQrColumn}
      footer={useMock && !qrContent ? <Button title="Pakai QR demo" variant="outline" onPress={() => setQrContent("DEMO-CPM-SUCCESS")} testID="btn-scan-demo" /> : undefined}>
      <Stack.Screen options={{ gestureEnabled: !busy }} />
      <CpmSummary outletName={outletName} amount={total} onEdit={onClose} disabled={busy} />
      <CpmScan detected={!!qrContent} onScan={setQrContent} />
      {qrContent ? <CpmConfirm busy={busy} disabled={false} onConfirm={() => onConfirm(qrContent)} onRescan={() => setQrContent("")} /> : null}
    </Screen>
  );
}
