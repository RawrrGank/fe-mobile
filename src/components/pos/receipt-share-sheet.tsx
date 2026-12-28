import { useRef, useState } from "react";
import { ActivityIndicator, Share } from "react-native";
import type Svg from "react-native-svg";

import { DrawingCapture } from "@/components/export/drawing";
import { exportHtmlPdf, exportPng, savesToFolder } from "@/components/export/export-file";
import { AppText, BottomSheet, Button, FlatRow, Notice } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useMerchant } from "@/hooks/use-reference";
import { errorMessage } from "@/lib/errors";
import { orders } from "@/services/orders";
import { track } from "@/services/product-analytics";
import { colors } from "@/theme";

import { isReceipt, receiptHtml, receiptText } from "./receipt";
import { buildReceiptDrawing, receiptFileName, receiptPage, receiptPixelWidth } from "./receipt-drawing";

type Props = { orderId: string; outletAddress?: string | null; visible: boolean; onClose: () => void };

/** Bagikan atau simpan struk sebagai gambar, PDF, atau teks (POS-06). */
export function ReceiptShareSheet(props: Props) {
  return (
    <BottomSheet visible={props.visible} onClose={props.onClose} title="Bagikan struk">
      {props.visible ? <ShareOptions {...props} /> : null}
    </BottomSheet>
  );
}

function ShareOptions({ orderId, outletAddress, onClose }: Props) {
  // Kunci "orders" ikut dimuat ulang setelah refund, jadi struk lama tidak terbagikan tanpa tanda DIREFUND.
  const { value: loaded, error: loadError, retry } = useApiQuery(["orders", "receipt", orderId], () => orders.receipt(orderId));
  const { value: merchant, loading: merchantLoading } = useMerchant();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const svg = useRef<Svg>(null);

  if (loadError) return <Notice tone="err" title="Struk gagal dimuat"><AppText variant="small">{loadError}</AppText><Button title="Coba lagi" variant="link" onPress={retry} /></Notice>;
  // Tunggu nama merchant: struk tanpa nama usaha tidak sesuai POS-06. Bila gagal dimuat, nama outlet dipakai.
  if (!loaded || merchantLoading) return <ActivityIndicator color={colors.tealDark} accessibilityLabel="Menyiapkan struk" />;
  if (!isReceipt(loaded)) return <Notice tone="warn">Pesanan ini belum lunas, jadi belum punya struk.</Notice>;

  const order = { ...loaded, outletAddress: loaded.outletAddress ?? outletAddress };
  const name = merchant?.businessName;
  const drawing = buildReceiptDrawing(order, name);

  const run = async (format: "png" | "pdf" | "text", action: () => Promise<unknown>, download = false) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      // `false`: pengguna batal memilih folder, jadi lembar tetap terbuka.
      if ((await action()) === false) return;
      track("receipt_exported", { format, action: download ? "save" : "share" });
      onClose();
    } catch (failure) {
      if (!(failure instanceof Error && failure.name === "AbortError")) setError(errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  const png = (download: boolean) => run("png", () => exportPng(drawing, svg.current!, {
    name: receiptFileName(order), title: download ? "Simpan struk" : "Bagikan struk", download, pixelWidth: receiptPixelWidth(drawing),
  }), download);
  const pdf = (download: boolean) => run("pdf", () => exportHtmlPdf(receiptHtml(order, name), receiptPage(drawing), {
    name: receiptFileName(order), title: download ? "Simpan struk" : "Bagikan struk", download,
  }), download);
  const text = () => run("text", () => Share.share({ message: receiptText(order, name), title: order.orderNumber }));

  return (
    <>
      <DrawingCapture ref={svg} drawing={drawing} />
      <FlatRow icon="image" title="Bagikan gambar" subtitle="PNG, langsung terlihat di chat" disabled={busy} onPress={() => void png(false)} testID="btn-receipt-png" />
      <FlatRow icon="file" title="Bagikan PDF" subtitle="Untuk arsip atau dicetak" disabled={busy} onPress={() => void pdf(false)} testID="btn-receipt-pdf" />
      <FlatRow icon="list" title="Bagikan teks" disabled={busy} onPress={() => void text()} bottomBorder={savesToFolder} testID="btn-receipt-text" />
      {savesToFolder ? (
        <>
          <FlatRow icon="download" title="Simpan gambar" disabled={busy} onPress={() => void png(true)} testID="btn-receipt-save-png" />
          <FlatRow icon="download" title="Simpan PDF" disabled={busy} onPress={() => void pdf(true)} bottomBorder={false} testID="btn-receipt-save-pdf" />
        </>
      ) : null}
      {busy ? <ActivityIndicator color={colors.tealDark} accessibilityLabel="Membuat struk" /> : null}
      {error ? <AppText color={colors.danger} accessibilityRole="alert">{error}</AppText> : null}
    </>
  );
}
