import * as Print from "expo-print";
import { useQueryClient } from "@tanstack/react-query";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, View } from "react-native";

import { iPadQrColumn, QrCode, useIPadQrFrame, useQrGraphic } from "@/components/payments";
import { ORDER_STATUS_COLOR } from "@/components/pos/order-row";
import { Receipt, receiptHtml } from "@/components/pos/receipt";
import { ReceiptShareSheet } from "@/components/pos/receipt-share-sheet";
import { AppText, BottomSheet, Button, ErrorView, Icon, LoadingView, Notice, Screen, TextField, confirmDialog } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useOrderWrites, usePaymentWrites } from "@/hooks/use-mutations";
import { useApiQuery } from "@/hooks/use-api-query";
import { useMerchant } from "@/hooks/use-reference";
import { outlets } from "@/services/outlets";
import { CONNECTION_LOST, errorMessage } from "@/lib/errors";
import { dateTime, rupiah, wibDay } from "@/lib/format";
import { simulateMockPayment } from "@/mocks/payments";
import { useMock } from "@/services/http";
import { methodLabel, orders, orderStatusLabel, REFUND_WINDOW_DAYS, type Order } from "@/services/orders";
import { track } from "@/services/product-analytics";
import { verifyOwner } from "@/store/app-lock-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors, fonts, radius } from "@/theme";

const DAY = 24 * 60 * 60 * 1000;

/** Calendar days in WIB between the payment and today (POS-10). */
const refundable = (order: Order) => {
  if (order.status !== "PAID") return false;
  const paid = Date.parse(`${wibDay(new Date(order.completedAt ?? order.createdAt))}T00:00:00Z`);
  const today = Date.parse(`${wibDay(new Date())}T00:00:00Z`);
  return (today - paid) / DAY <= REFUND_WINDOW_DAYS;
};

/** Order QRIS/tunai: QR menunggu bayar, status, struk, batal, dan refund (POS-04–06, POS-10, POS-14, POS-17). */
export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const owner = !isCashier(user);
  const cashierOutletId = user?.outlet?.id;
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED") && owner;
  const writes = useOrderWrites();
  const { reopen } = writes;
  const paymentWrites = usePaymentWrites();
  const client = useQueryClient();
  // Di luar kelompok invalidasi "sales": memuat ulang otomatis saat `reopen` berjalan akan mengulang `reopen`.
  const orderKey = ["order-detail", id, owner, suspended, cashierOutletId];
  const { value: order, error, retry } = useApiQuery(orderKey, async () => {
    const detail = await orders.detail(id);
    // POS-17: order PENDING dibuka ulang untuk mendapatkan QR dan sisa masa berlakunya.
    const canReopen = !suspended && (owner || (!!detail.outlet && detail.outlet.id === cashierOutletId));
    // CPM tidak punya QR, jadi tidak ada yang perlu dibuka ulang.
    return canReopen && detail.status === "PENDING" && detail.payment?.qrMode !== "CPM" && !detail.payment?.qrString ? reopen(id) : detail;
  }, { enabled: !!id });
  const setOrder = (next: Order) => { client.setQueryData(orderKey, next); };
  const canManageOrder = !suspended && (owner || (!!order?.outlet && order.outlet.id === cashierOutletId));
  const receiptOutletId = order?.outlet?.id;
  const { value: receiptOutlet } = useApiQuery(["outlets", "detail", receiptOutletId], () => outlets.detail(receiptOutletId!),
    { enabled: owner && !!receiptOutletId && !order?.outletAddress });
  const merchantName = useMerchant().value?.businessName;
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [fullscreen, setFullscreen] = useState(false);
  const qrFrame = useIPadQrFrame(260, 32);
  const fullscreenQrFrame = useIPadQrFrame(520, 48, 0.65);
  const [refundOpen, setRefundOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [disconnected, setDisconnected] = useState(false);
  const locked = useRef(false);
  const validity = order?.payment?.validityPeriod ? Date.parse(order.payment.validityPeriod) : 0;
  const seconds = Math.max(0, Math.ceil((validity - now) / 1000));
  const pending = order?.status === "PENDING";
  const live = pending && canManageOrder && seconds > 0;

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [live]);

  // NOTIF-03: layar berubah ke Lunas ≤3 detik — polling status selama QR aktif dan layar terbuka.
  useFocusEffect(useCallback(() => {
    if (!pending || !id) return;
    let alive = true;
    let failures = 0;
    const tick = async () => {
      try {
        const detail = await orders.detail(id);
        failures = 0;
        if (alive) setDisconnected(false);
        if (alive && detail.status !== "PENDING") client.setQueryData(["order-detail", id, owner, suspended, cashierOutletId], detail);
      } catch {
        // Satu kegagalan sesaat diabaikan; "Cek status" menampilkan galatnya sendiri.
        failures += 1;
        if (alive && failures >= 2) setDisconnected(true);
      }
    };
    let running = false;
    const timer = setInterval(() => {
      if (running) return;
      running = true;
      void tick().finally(() => { running = false; });
    }, 1500);
    return () => { alive = false; clearInterval(timer); };
  }, [pending, id, owner, suspended, cashierOutletId, client]));

  const run = async (action: () => Promise<void>, title: string) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      Alert.alert(title, errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const graphic = useQrGraphic(live ? order?.payment?.qrString ?? undefined : undefined);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/kasir"));

  if (error && !order) return <Screen title="Transaksi" back={back}><ErrorView message={error} onRetry={retry} /></Screen>;
  if (!order || !id) return <Screen title="Transaksi" back={back}><LoadingView /></Screen>;

  const paymentId = order.payment?.paymentId;
  const cpm = order.payment?.qrMode === "CPM";
  const rejected = cpm && order.status === "CANCELLED" && order.payment?.status === "FAILED";

  // POS-14: cek status manual lewat inquiry pembayaran.
  const check = () =>
    run(async () => {
      // Inquiry tidak mengubah status CPM; cukup muat ulang order.
      if (paymentId && !cpm) await paymentWrites.inquiry(paymentId);
      await client.refetchQueries({ queryKey: orderKey });
    }, "Gagal cek status");

  const cancel = () =>
    confirmDialog("Batalkan order?", "QR tidak bisa dibayar lagi dan stok yang direservasi dilepas.", [
      { text: "Kembali", style: "cancel" },
      { text: "Batalkan", style: "destructive", onPress: () => void run(async () => setOrder(await writes.cancel(id)), "Gagal membatalkan") },
    ]);

  const refund = () => {
    if (!reason.trim()) return setReasonError("Alasan refund wajib diisi");
    void run(async () => {
      if (!(await verifyOwner(`Refund ${rupiah(order.netTotal)} untuk ${order.orderNumber}.`))) return;
      setOrder(await writes.refund(id, reason.trim()));
      setRefundOpen(false);
    }, "Refund ditolak");
  };

  const reprint = () =>
    run(async () => {
      const receipt = await orders.receipt(id).catch(() => order);
      await Print.printAsync({ html: receiptHtml({ ...receipt, outletAddress: receipt.outletAddress ?? receiptOutlet?.address }, merchantName) });
      track("receipt_exported", { format: "pdf", action: "print" });
    }, "Gagal mencetak struk");

  const done = order.status === "PAID" || order.status === "REFUNDED";

  return (
    <Screen
      background={colors.surface}
      title={order.orderNumber}
      contentStyle={pending ? iPadQrColumn : undefined}
      headerRight={!owner ? <Pressable accessibilityRole="button" accessibilityLabel="Keluar"
        disabled={busy} onPress={() => void logout()} hitSlop={12}><Icon name="out" size={22} /></Pressable> : undefined}
      back={back}
      footer={
        pending && canManageOrder ? (
          <>
            {live ? (
              <View style={[styles.footerActions, iPadQrColumn]}>
                <View style={{ flex: 1 }}><Button title="Cek status" variant="outline" loading={busy} onPress={() => void check()} testID="btn-order-check" /></View>
                <View style={{ flex: 1 }}><Button title="Batalkan" variant="danger" disabled={busy} onPress={cancel} testID="btn-order-cancel" /></View>
              </View>
            ) : (
              <Button title="Cek status" variant="outline" style={iPadQrColumn} loading={busy} onPress={() => void check()} />
            )}
            {useMock && live && paymentId ? (
              <Button title="Simulasikan pembayaran" style={iPadQrColumn} disabled={busy} onPress={() => { simulateMockPayment(paymentId); void check(); }} testID="btn-order-simulate" />
            ) : null}
          </>
        ) : !pending ? (
          <>
            {done ? (
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}><Button title="Cetak ulang" icon="receipt" variant="outline" disabled={busy} onPress={() => void reprint()} testID="btn-order-print" /></View>
                <View style={{ flex: 1 }}><Button title="Bagikan" icon="share" variant="outline" disabled={busy} onPress={() => setShareOpen(true)} testID="btn-order-share" /></View>
              </View>
            ) : null}
            {/* T-6: kembali ke katalog yang sama (bukan instance baru) agar tombol X Pemilik tetap sekali ketuk. */}
            <Button title="Transaksi baru" onPress={() => router.dismissTo({ pathname: "/kasir", params: { view: "catalog", t: String(Date.now()) } })} testID="btn-new-transaction" />
          </>
        ) : undefined
      }
    >
      <View style={styles.head}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={ORDER_STATUS_COLOR[order.status]} accessibilityLiveRegion="polite">
          {pending && canManageOrder && !live && validity
            ? "QR kedaluwarsa"
            : rejected ? "Pembayaran ditolak"
            : order.status === "PAID" ? `${orderStatusLabel[order.status]} · ${methodLabel[order.method]}` : orderStatusLabel[order.status]}
        </AppText>
        <AppText style={styles.total}>{rupiah(order.netTotal)}</AppText>
        {order.method === "CASH" && order.change != null && order.status === "PAID" ? (
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 14 }}>Kembalian {rupiah(order.change)}</AppText>
        ) : null}
      </View>

      {useMock && pending ? <AppText variant="caption" color={colors.muted} center>Mode demo · QR tidak menerima pembayaran sungguhan</AppText> : null}

      {pending && disconnected ? <Notice tone="err">{CONNECTION_LOST}</Notice> : null}

      {pending && cpm ? <Notice tone="warn">Pembayaran sedang dikonfirmasi. Jangan menagih ulang sampai status berubah.</Notice> : null}

      {live && graphic ? (
        <View style={{ alignItems: "center", gap: 8 }}>
          <Pressable onPress={() => setFullscreen(true)} style={[styles.qr, qrFrame]} accessibilityRole="button" accessibilityLabel="Tampilkan QR layar penuh">
            <QrCode graphic={graphic} />
          </Pressable>
          <AppText>Berlaku <AppText weight="bold">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</AppText></AppText>
          <Button title="Layar penuh" variant="link" onPress={() => setFullscreen(true)} />
        </View>
      ) : null}

      {order.status === "REFUNDED" ? (
        <Notice tone="info" icon="info" title="Order direfund">
          {[order.refundedAt ? dateTime(order.refundedAt) : null, order.refundReason].filter(Boolean).join(" · ")
            + (order.method === "QRIS" ? ". Refund QRIS hanya pencatatan, dana tidak dikembalikan otomatis." : "")}
        </Notice>
      ) : null}
      {order.status === "EXPIRED" || order.status === "CANCELLED" ? (
        <Notice tone="mut" icon="info">Stok yang direservasi untuk order ini sudah dilepas.</Notice>
      ) : null}

      {pending && !canManageOrder ? <Notice tone="info">{suspended ? "Merchant ditangguhkan." : "Hubungi pemilik untuk membuka atau membatalkan order dari outlet lama."}</Notice> : null}
      <Receipt order={{ ...order, outletAddress: order.outletAddress ?? receiptOutlet?.address }} merchantName={merchantName} />
      {order.payment?.referenceNo ? <AppText>Referensi pembayaran {order.payment.referenceNo}</AppText> : null}
      {owner && paymentId ? <Button title="Lihat detail pembayaran" variant="link"
        onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: paymentId } })} /> : null}

      {owner && !suspended && order.status === "PAID" ? (
        refundable(order) ? (
          <Button title="Refund order" variant="danger" disabled={busy} onPress={() => { setReason(""); setReasonError(""); setRefundOpen(true); }} testID="btn-order-refund" />
        ) : (
          <AppText variant="caption" color={colors.muted} center>Refund hanya bisa dalam {REFUND_WINDOW_DAYS} hari kalender (WIB) sejak transaksi.</AppText>
        )
      ) : null}

      <BottomSheet visible={refundOpen} onClose={() => setRefundOpen(false)} title="Refund order penuh">
        <AppText variant="small" color={colors.muted}>
          {rupiah(order.netTotal)} · stok semua item dikembalikan.
          {order.method === "QRIS" ? " Untuk QRIS, refund hanya dicatat tanpa pengembalian dana otomatis." : " Kembalikan uang tunai ke pembeli."}
        </AppText>
        <TextField label="Alasan refund" value={reason} onChangeText={(v) => { setReason(v); setReasonError(""); }} error={reasonError || undefined}
          maxLength={200} autoFocus placeholder="Contoh: pesanan salah dibuat" />
        <Button title="Refund" variant="danger" loading={busy} onPress={refund} testID="btn-refund-confirm" />
      </BottomSheet>

      <ReceiptShareSheet orderId={id} outletAddress={receiptOutlet?.address} visible={shareOpen} onClose={() => setShareOpen(false)} />

      <Modal visible={fullscreen && !!graphic} animationType="fade" onRequestClose={() => setFullscreen(false)}>
        <Pressable style={styles.full} onPress={() => setFullscreen(false)} accessibilityLabel="Tutup layar penuh">
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 30 }}>{rupiah(order.netTotal)}</AppText>
          <View style={[styles.fullQr, fullscreenQrFrame]}>{graphic ? <QrCode graphic={graphic} /> : null}</View>
          <AppText color={colors.muted}>Pindai dengan aplikasi pembayaran · ketuk untuk menutup</AppText>
          {pending && disconnected ? <AppText color={colors.danger} center>{CONNECTION_LOST}</AppText> : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerActions: { flexDirection: "row", gap: 10 },
  head: { alignItems: "center", gap: 2, paddingTop: 2 },
  total: { fontFamily: fonts.extrabold, fontSize: 38, lineHeight: 46, letterSpacing: -0.5 },
  qr: { width: "100%", maxWidth: 260, aspectRatio: 1, padding: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSoft },
  full: { flex: 1, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  fullQr: { width: "100%", maxWidth: 520, aspectRatio: 1 },
});
