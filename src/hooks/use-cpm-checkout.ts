import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { useOrderWrites } from "@/hooks/use-mutations";
import { posCpmAttempt } from "@/services/cpm-attempt";
import { ApiError } from "@/services/http";
import { orders, type CpmCheckout, type Order } from "@/services/orders";
import { payments } from "@/services/payments";
import { useCart } from "@/store/cart-store";
import { useAuthStore } from "@/store/session-store";

/**
 * Percobaan bayar yang tersimpan di perangkat:
 * - `checking`: sedang dibaca.
 * - `none`: tidak ada, bebas membayar.
 * - `unsent`: belum tercatat di server; pindai ulang memakai ID yang sama.
 * - `unknown`: status belum bisa dipastikan, pelanggan mungkin sudah terdebit.
 */
export type CpmRecovery = "checking" | "none" | "unsent" | "unknown";

const matchesCart = (order: Order) => {
  const { items } = useCart.getState();
  return order.items.length === items.length
    && order.items.every((line) => items.some((item) => item.productId === line.productId && item.quantity === line.quantity));
};

/**
 * Checkout keranjang dengan memindai QR pelanggan (POS-19). `requestId` disimpan sebelum tagihan dikirim dan
 * dipakai ulang sampai hasilnya pasti, supaya pelanggan tidak tertagih dua kali.
 */
export function useCpmCheckout() {
  const userId = useAuthStore((state) => state.user?.id);
  const { checkoutCpm } = useOrderWrites();
  const [recovery, setRecovery] = useState<CpmRecovery>("checking");
  const [rejected, setRejected] = useState(false);

  /** Hasil sudah pasti tercatat. Mengembalikan true bila pindah ke layar order. */
  const settle = useCallback(async (attemptId: string, order: Order, ownCart: boolean) => {
    if (!userId || useAuthStore.getState().user?.id !== userId) return true;
    // Gagal menghapus tidak berbahaya: ID lama hanya mengembalikan order yang sama.
    await posCpmAttempt.clear(userId, attemptId).catch(() => undefined);
    setRecovery("none");
    if (order.status === "CANCELLED" || order.status === "EXPIRED") {
      setRejected(true);
      return false;
    }
    // Percobaan lama bisa milik pelanggan sebelumnya; keranjang yang berbeda tidak ikut terhapus.
    if (ownCart || matchesCart(order)) useCart.getState().clear();
    router.replace({ pathname: "/kasir/order/[id]", params: { id: order.id } });
    return true;
  }, [userId]);

  /** Pastikan percobaan tersimpan ke server. Mengembalikan true bila pindah ke layar order. */
  const check = useCallback(async () => {
    try {
      const id = userId ? await posCpmAttempt.read(userId) : null;
      if (!userId || !id) {
        setRecovery("none");
        return false;
      }
      const payment = await payments.detail(id).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      });
      if (!payment) {
        const abandoned = !useCart.getState().items.length;
        if (abandoned) await posCpmAttempt.clear(userId, id);
        setRecovery(abandoned ? "none" : "unsent");
        return false;
      }
      if (!payment.orderId) throw new Error("Pembayaran tidak terhubung ke pesanan.");
      return await settle(id, await orders.detail(payment.orderId), false);
    } catch {
      setRecovery("unknown");
      return false;
    }
  }, [settle, userId]);

  useEffect(() => {
    const timer = setTimeout(() => void check(), 0);
    return () => clearTimeout(timer);
  }, [check]);

  /** Tagih keranjang. Mengembalikan true bila pindah ke layar order; melempar bila server menolak permintaannya. */
  const charge = async (body: Omit<CpmCheckout, "requestId">) => {
    if (!userId) throw new Error("Masuk kembali sebelum memproses pembayaran.");
    setRejected(false);
    const saved = await posCpmAttempt.read(userId);
    const requestId = saved ?? randomUUID();
    await posCpmAttempt.save(userId, requestId);
    let order: Order;
    try {
      order = await checkoutCpm({ ...body, requestId });
    } catch (error) {
      if (useAuthStore.getState().user?.id !== userId) return true;
      // Jaringan putus atau 5xx berarti belum pasti, kecuali penyedia QRIS memang belum dikonfigurasi.
      const refused = error instanceof ApiError && (error.status < 500 || error.code === "SERVICE_UNAVAILABLE");
      if (refused && !saved) {
        await posCpmAttempt.clear(userId, requestId).catch(() => undefined);
        setRecovery("none");
        throw error;
      }
      const left = await check();
      if (refused && !left) throw error;
      return left;
    }
    return settle(requestId, order, !saved);
  };

  /** Keranjang sudah dibayar dengan cara lain, jadi percobaan yang belum terkirim tidak dipakai lagi. */
  const discard = async () => {
    const id = userId ? await posCpmAttempt.read(userId) : null;
    if (userId && id) await posCpmAttempt.clear(userId, id);
  };

  const recheck = () => {
    setRecovery("checking");
    void check();
  };

  return { recovery, rejected, charge, discard, recheck };
}
