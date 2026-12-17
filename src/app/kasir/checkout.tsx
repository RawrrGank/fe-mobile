import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";

import { CartLines } from "@/components/pos/cart-lines";
import { AppText, BottomSheet, Button, Card, Chip, Icon, InfoRow, Notice, Screen, TextField } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useOutlets } from "@/hooks/use-outlets";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, useSession } from "@/store/session-store";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { errorMessage } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { discountAmount, orders, type CartLine } from "@/services/orders";
import { DEFAULT_QRIS_LIMITS, payments } from "@/services/payments";
import { cartTotals, useCart } from "@/store/cart-store";
import { colors, fonts } from "@/theme";

type DiscountType = "none" | "NOMINAL" | "PERCENT";

/** Quick cash buttons: exact amount, then the next round notes. */
function cashOptions(total: number) {
  const options = new Set<number>([total]);
  for (const note of [10_000, 20_000, 50_000, 100_000]) {
    const rounded = Math.ceil(total / note) * note;
    if (rounded > total) options.add(rounded);
  }
  return [...options].slice(0, 4);
}

/** Ringkasan pesanan & pembayaran — prototype `M.dynrev` (POS-02/03/04/09). */
export default function Checkout() {
  const logout = useLogout();
  const user = useSession((state) => state.user);
  const cashier = isCashier(user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED") && !cashier;
  const selection = useOutletStore((state) => state.checkoutOutletId);
  const { value: active, error: outletError } = useOutlets("ACTIVE", !cashier);
  const outlet = cashier ? user?.outlet : active?.find((item) => item.id === selection) ?? (active?.length === 1 ? active[0] : undefined);
  const outletId = cashier ? undefined : outlet?.id;
  const items = useCart((s) => s.items);
  const note = useCart((s) => s.note);
  const discount = useCart((s) => s.discount);
  const setNote = useCart((s) => s.setNote);
  const setDiscount = useCart((s) => s.setDiscount);
  const applyValidation = useCart((s) => s.applyValidation);
  const clear = useCart((s) => s.clear);
  const [discountType, setDiscountType] = useState<DiscountType>(discount?.type ?? "none");
  const [discountValue, setDiscountValue] = useState(discount ? String(discount.value) : "");
  const [changed, setChanged] = useState("");
  const [cashOpen, setCashOpen] = useState(false);
  const [cash, setCash] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const { gross, count } = cartTotals(items);
  const cut = discountAmount(gross, discount);
  const total = gross - cut;
  const lines = (): CartLine[] => items.map(({ productId, quantity }) => ({ productId, quantity }));

  // POS-02: ambil harga/stok terbaru dari server sebelum membayar.
  const revalidate = useCallback(async () => {
    const current = useCart.getState().items;
    if (!outlet || !current.length) return true;
    const result = await orders.validate(current.map(({ productId, quantity }) => ({ productId, quantity })), outletId);
    const updated = applyValidation(result);
    if (!result.valid || updated) {
      setChanged(
        result.lines.filter((line) => line.ok === false).map((line) => `${line.name ?? "Produk"}: ${line.reason ?? "tidak tersedia"}`).join("\n")
        || "Harga atau stok produk berubah. Keranjang sudah diperbarui.",
      );
      return false;
    }
    return true;
  }, [applyValidation, outlet, outletId]);

  useEffect(() => {
    const timer = setTimeout(() => void revalidate().catch(() => undefined), 0);
    return () => clearTimeout(timer);
  }, [revalidate]);

  useEffect(() => {
    const value = Number(discountValue);
    setDiscount(discountType === "none" || !value ? undefined : { type: discountType, value: discountType === "PERCENT" ? Math.min(value, 100) : value });
  }, [discountType, discountValue, setDiscount]);

  const pay = async (method: "CASH" | "QRIS") => {
    if (locked.current || !outlet || suspended) return;
    locked.current = true;
    setBusy(true);
    setChanged("");
    try {
      if (!(await revalidate())) {
        setCashOpen(false);
        return;
      }
      const body = { outletId, items: lines(), discount, orderNote: note.trim() || undefined };
      const order = method === "CASH"
        ? await orders.checkoutCash({ ...body, cashReceived: Number(cash) })
        : await orders.checkoutQris(body);
      setCashOpen(false);
      clear();
      router.replace({ pathname: "/kasir/order/[id]", params: { id: order.id } });
    } catch (error) {
      setCashOpen(false);
      // POS-02/04: perubahan data atau perebutan stok → keranjang dipertahankan lalu diperbarui.
      if (cashier && error instanceof ApiError && error.status === 403 && error.code === "OUTLET_INACTIVE") return;
      if (error instanceof ApiError && ["OUTLET_INACTIVE", "OUTLET_NOT_FOUND"].includes(error.code ?? "")) {
        useOutletStore.getState().invalidate();
        Alert.alert("Outlet tidak tersedia", "Kembali ke mode Kasir dan pilih outlet aktif.");
      } else if (error instanceof ApiError && error.status === 409) {
        await revalidate().catch(() => undefined);
        Alert.alert("Checkout ditolak", errorMessage(error));
      } else {
        Alert.alert("Checkout gagal", errorMessage(error));
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const tooBig = cut > 0 && discount?.type === "NOMINAL" && discount.value > gross;
  const { value: limits } = usePaymentRequest(payments.limits);
  const { min, max } = limits ?? DEFAULT_QRIS_LIMITS;
  const qrisDisabled = total < min || total > max;
  const cashValue = Number(cash);

  return (
    <Screen
      title="Ringkasan Pesanan"
      headerRight={cashier ? <Pressable accessibilityRole="button" accessibilityLabel="Keluar"
        disabled={busy} onPress={() => void logout()} hitSlop={12}><Icon name="out" size={22} /></Pressable> : undefined}
      back={() => (router.canGoBack() ? router.back() : router.replace("/kasir"))}
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Button title="Tunai" icon="cash" variant="outline" disabled={suspended || !outlet || !count || busy || tooBig}
              onPress={() => { setCash(String(total)); setCashOpen(true); }} testID="btn-pay-cash" />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="QRIS" icon="qr" loading={busy} disabled={suspended || !outlet || !count || qrisDisabled || tooBig} onPress={() => void pay("QRIS")} testID="btn-pay-qris" />
          </View>
        </View>
      }
    >
      {outlet ? <Notice tone="info">{`${outlet.name} · ${outlet.code}`}</Notice> : <Notice tone="info">{outletError ?? "Pilih outlet aktif di mode Kasir."}</Notice>}
      {changed ? <Notice tone="warn" title="Keranjang diperbarui">{changed}</Notice> : null}
      <CartLines />
      <Button title="Tambah produk lain" variant="link" icon="plus" onPress={() => router.back()} />

      <TextField label="Catatan pesanan (opsional)" value={note} onChangeText={setNote} maxLength={40} placeholder="Contoh: meja 4" />

      <View style={{ gap: 8 }}>
        <AppText variant="h2">Diskon</AppText>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {([["none", "Tanpa diskon"], ["NOMINAL", "Rupiah"], ["PERCENT", "Persen"]] as const).map(([key, label]) => (
            <Chip key={key} label={label} selected={discountType === key} onPress={() => { setDiscountType(key); setDiscountValue(""); }} />
          ))}
        </View>
        {discountType !== "none" ? (
          <TextField
            label={discountType === "PERCENT" ? "Diskon (%)" : "Diskon (Rp)"}
            value={discountValue}
            onChangeText={(v) => setDiscountValue(onlyDigits(v).slice(0, discountType === "PERCENT" ? 3 : 9))}
            keyboardType="number-pad"
            error={tooBig ? "Diskon tidak boleh melebihi total" : undefined}
          />
        ) : null}
      </View>

      <Card>
        <InfoRow label={`Subtotal (${count} item)`} value={rupiah(gross)} />
        {cut ? <InfoRow label="Diskon" value={`−${rupiah(cut)}`} /> : null}
        <InfoRow label="Total" value={<AppText style={{ fontFamily: fonts.extrabold, fontSize: 18 }}>{rupiah(total)}</AppText>} last />
      </Card>
      {count && total < 1 ? <AppText variant="caption" color={colors.muted}>Total Rp0 hanya bisa diselesaikan dengan tunai.</AppText> : null}
      {total > 0 && total < min ? <AppText variant="caption" color={colors.danger}>QRIS minimal {rupiah(min)} per transaksi.</AppText> : null}
      {total > max ? <AppText variant="caption" color={colors.danger}>QRIS maksimal {rupiah(max)} per transaksi.</AppText> : null}

      <BottomSheet visible={cashOpen} onClose={() => setCashOpen(false)} title={`Bayar tunai · ${rupiah(total)}`}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {cashOptions(total).map((amount, index) => (
            <Chip key={amount} label={index === 0 ? "Uang pas" : rupiah(amount)} selected={cashValue === amount} onPress={() => setCash(String(amount))} />
          ))}
        </View>
        <TextField label="Uang diterima" value={cash} onChangeText={(v) => setCash(onlyDigits(v).slice(0, 10))} keyboardType="number-pad"
          prefix={<AppText color={colors.muted}>Rp</AppText>} error={cash && cashValue < total ? "Uang diterima kurang dari total" : undefined} />
        <Card>
          <InfoRow label="Kembalian" value={<AppText style={{ fontFamily: fonts.extrabold, fontSize: 18 }}>{rupiah(Math.max(0, cashValue - total))}</AppText>} last />
        </Card>
        <Button title="Bayar" loading={busy} disabled={!cash || cashValue < total} onPress={() => void pay("CASH")} testID="btn-cash-confirm" />
      </BottomSheet>
    </Screen>
  );
}
