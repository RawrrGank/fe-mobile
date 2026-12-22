import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { FlatRow } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { payments } from "@/services/payments";
import { clock, secondsLeft, useActiveQr } from "@/store/active-qr-store";
import { colors } from "@/theme";

/**
 * Baris datar "N QR menunggu pembayaran" untuk Beranda. Hanya menghitung QR yang dibuat di
 * perangkat ini (memori sesi); QR dari perangkat lain muncul di bagian Menunggu pembayaran Riwayat.
 */
export function PendingQrRow({ outletId }: { outletId?: string | null }) {
  const items = useActiveQr((state) => state.items);
  const [now, setNow] = useState(Date.now);

  // Buang QR yang sudah dibayar atau dibatalkan dari tempat lain.
  useFocusEffect(useCallback(() => {
    let active = true;
    for (const item of useActiveQr.getState().items) {
      void payments.detail(item.paymentId).then((detail) => {
        if (active && detail.status !== "PENDING") useActiveQr.getState().remove(item.paymentId);
      }).catch(() => undefined);
    }
    return () => { active = false; };
  }, []));

  const hasItems = items.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasItems]);

  const live = items
    .filter((item) => !outletId || item.outlet?.id === outletId)
    .map((item) => ({ item, seconds: secondsLeft(item.validityPeriod, now) ?? 0 }))
    .filter((entry) => entry.seconds > 0)
    .sort((left, right) => left.seconds - right.seconds);
  if (!live.length) return null;

  const first = live[0];
  const detail = [rupiah(first.item.amount), first.item.outlet?.name, `sisa ${clock(first.seconds)}`].filter(Boolean).join(" · ");
  return (
    <FlatRow dot={colors.warning} title={`${live.length} QR menunggu pembayaran`}
      subtitle={live.length > 1 ? `Berakhir lebih dulu: ${detail}` : detail} link="Buka" tone="alert"
      onPress={() => live.length === 1
        ? router.push({ pathname: "/qr/[id]", params: { id: first.item.paymentId } })
        : router.push("/transactions")}
      testID="row-qr-menunggu" />
  );
}
