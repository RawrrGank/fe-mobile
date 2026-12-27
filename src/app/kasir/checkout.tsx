import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";

import { CartLines } from "@/components/pos/cart-lines";
import { NoteTemplateChips } from "@/components/pos/note-template-chips";
import { AppText, BottomSheet, Button, Card, Chip, confirmDialog, Icon, InfoRow, Keypad, Notice, Screen, TextField, type KeypadKey } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useOutlets } from "@/hooks/use-outlets";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { useOrderWrites } from "@/hooks/use-mutations";
import { useApiQuery } from "@/hooks/use-api-query";
import { discountLimitOf, exceedsDiscountLimit } from "@/lib/discount";
import { errorMessage } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { discountAmount, orders, type CartLine } from "@/services/orders";
import { NOTE_MAX_LENGTH } from "@/services/note-templates";
import { DEFAULT_QRIS_LIMITS, payments } from "@/services/payments";
import { cartTotals, useCart } from "@/store/cart-store";
import { colors, fonts } from "@/theme";

type DiscountType = "none" | "NOMINAL" | "PERCENT";

/** Pintasan tunai: uang pas, lalu dua nominal bulat berikutnya (mis. Rp71.000 → Rp80.000, Rp100.000). */
function cashOptions(total: number) {
  const options = new Set<number>([total]);
  for (const note of [10_000, 20_000, 50_000, 100_000]) {
    const rounded = Math.ceil(total / note) * note;
    if (rounded > total) options.add(rounded);
  }
  return [...options].slice(0, 3);
}

/** Uang diterima lebih dari 10× total (dan > Rp200.000) kemungkinan salah ketik. */
const suspiciousCash = (cash: number, total: number) => cash > total * 10 && cash > 200_000;

/** Ringkasan pesanan & pembayaran — prototype `M.dynrev` (POS-02/03/04/09). */
export default function Checkout() {
  const logout = useLogout();
  const user = useAuthStore((state) => state.user);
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
  const writes = useOrderWrites();

  const { gross, count } = cartTotals(items);
  const cut = discountAmount(gross, discount);
  const total = gross - cut;
  const lines = (): CartLine[] => items.map(({ productId, quantity, note }) => ({ productId, quantity, note: note?.trim() || undefined }));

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
    // Persen di atas 100 tidak dipakai; layar menolaknya lewat `tooBig`.
    setDiscount(discountType === "none" || !value || (discountType === "PERCENT" && value > 100) ? undefined : { type: discountType, value });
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
        ? await writes.checkoutCash({ ...body, cashReceived: Number(cash) })
        : await writes.checkoutQris(body);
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
      } else if (error instanceof ApiError && (error.status === 409 || ["INSUFFICIENT_STOCK", "PRODUCT_INACTIVE"].includes(error.code ?? ""))) {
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

  const tooBig = discountType === "PERCENT" ? Number(discountValue) > 100 : cut > 0 && discount?.type === "NOMINAL" && discount.value > gross;
  const discountLimit = discountLimitOf(user);
  const overLimit = !tooBig && gross > 0 && exceedsDiscountLimit(gross, discount, discountLimit);
  const discountError = tooBig
    ? discountType === "PERCENT" ? "Diskon maksimal 100%" : "Diskon tidak boleh melebihi total"
    : overLimit ? `Batas diskon kamu ${discountLimit}% (${rupiah(Math.floor((gross * discountLimit) / 100))}). Minta pemilik untuk diskon lebih besar.` : undefined;
  const { value: limits } = useApiQuery(["payments", "limits"], payments.limits, { staleTime: 60_000 });
  const { min, max } = limits ?? DEFAULT_QRIS_LIMITS;
  const qrisDisabled = total < min || total > max;
  const cashValue = Number(cash);
  const scanDisabled = suspended || !outlet || !count || busy || !!discountError || total < min || (limits?.cpmMax != null && total > limits.cpmMax);

  // Server belum bisa mengaitkan hasil pindai QR pelanggan ke pesanan, jadi kasir diberi tahu sebelum menagih.
  const scanQr = async () => {
    if (locked.current || scanDisabled || !outlet) return;
    locked.current = true;
    setBusy(true);
    setChanged("");
    try {
      if (!(await revalidate())) return;
      confirmDialog("Tagih lewat Pindai QR?",
        `${rupiah(total)} dicatat sebagai pembayaran QRIS biasa, bukan pesanan. Stok tidak berkurang, dan tidak masuk Riwayat Kasir. Keranjang dikosongkan setelah pembayaran berhasil.`, [
          { text: "Batal", style: "cancel" },
          { text: "Lanjut pindai", onPress: () => router.push({ pathname: "/qris-cpm", params: { outletId: outlet.id, amount: String(total), fromCart: "1" } }) },
        ]);
    } catch (error) {
      Alert.alert("Pindai QR belum bisa dibuka", errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Ringkasan Pesanan"
      headerRight={cashier ? <Pressable accessibilityRole="button" accessibilityLabel="Keluar"
        disabled={busy} onPress={() => void logout()} hitSlop={12}><Icon name="out" size={22} /></Pressable> : undefined}
      back={() => (router.canGoBack() ? router.back() : router.replace("/kasir"))}
      footerBorder
      footer={
        <>
          <Button title="Buat QR" icon="qr" loading={busy} disabled={suspended || !outlet || !count || qrisDisabled || !!discountError} onPress={() => void pay("QRIS")} testID="btn-pay-qris" />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button title="Pindai QR" icon="scan" variant="outline" disabled={scanDisabled} onPress={() => void scanQr()} testID="btn-scan-qr-checkout" />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Tunai" icon="cash" variant="outline" disabled={suspended || !outlet || !count || busy || !!discountError}
                onPress={() => { setCash(""); setCashOpen(true); }} testID="btn-pay-cash" />
            </View>
          </View>
        </>
      }
    >
      {outlet ? <Notice tone="info" icon="info">{`${outlet.name} · ${outlet.code}`}</Notice> : <Notice tone="info" icon="info">{outletError ?? "Pilih outlet aktif di mode Kasir."}</Notice>}
      {changed ? <Notice tone="warn" title="Keranjang diperbarui">{changed}</Notice> : null}
      <CartLines noteOutletId={outlet?.id} />
      <Button title="Tambah produk lain" variant="link" icon="plus" onPress={() => router.back()} />

      <TextField label="Catatan pesanan (opsional)" value={note} onChangeText={setNote} maxLength={NOTE_MAX_LENGTH} placeholder="Contoh: meja 4" />
      <NoteTemplateChips kind="ORDER" outletId={outlet?.id} note={note} maxLength={NOTE_MAX_LENGTH} onChange={setNote} />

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
            error={discountError}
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

      {/* T-5: layar keypad tunai. Mulai kosong supaya angka baru tidak menyambung ke total. */}
      <BottomSheet visible={cashOpen} onClose={() => setCashOpen(false)} title="Bayar tunai">
        <View style={{ alignItems: "center", gap: 6 }}>
          <AppText color={colors.muted}>Total {rupiah(total)}</AppText>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 48 }} color={cash ? colors.ink : colors.placeholder} adjustsFontSizeToFit numberOfLines={1}
            accessibilityLiveRegion="polite" testID="cash-amount">
            {rupiah(cashValue)}
          </AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 16 }}>
            {cashOptions(total).map((amount, index) => (
              <Pressable key={amount} onPress={() => setCash(String(amount))} accessibilityRole="button" hitSlop={4} style={{ minHeight: 44, justifyContent: "center" }}
                testID={index === 0 ? "cash-exact" : `cash-option-${amount}`}>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.link}>{index === 0 ? `Uang pas · ${rupiah(amount)}` : rupiah(amount)}</AppText>
              </Pressable>
            ))}
          </View>
          <View style={{ minHeight: 24, alignItems: "center" }} accessibilityLiveRegion="polite">
            {!cash ? (
              <AppText variant="small" color={colors.muted}>Masukkan uang yang diterima</AppText>
            ) : cashValue < total ? (
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.danger}>Kurang {rupiah(total - cashValue)}</AppText>
            ) : (
              <>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>Kembalian {rupiah(cashValue - total)}</AppText>
                {suspiciousCash(cashValue, total) ? <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.warning}>Periksa lagi · lebih dari 10× total</AppText> : null}
              </>
            )}
          </View>
        </View>
        <Keypad compact disabled={busy} onKey={(key: KeypadKey) => setCash((current) => {
          if (key === "del") return current.slice(0, -1);
          const next = (current + key).replace(/^0+/, "");
          return next.length <= 9 ? next : current;
        })} />
        <Button title={cash && cashValue >= total ? `Bayar · kembalian ${rupiah(cashValue - total)}` : "Bayar"} loading={busy}
          disabled={!count || !cash || cashValue < total} onPress={() => void pay("CASH")} testID="btn-cash-confirm" />
      </BottomSheet>
    </Screen>
  );
}
