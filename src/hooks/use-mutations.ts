import { useMutation } from "@tanstack/react-query";
import { useCallback } from "react";

import { invalidateGroup, type InvalidationGroup } from "@/lib/query-client";
import { cashiers } from "@/services/cashiers";
import { notifications } from "@/services/notifications";
import { orders } from "@/services/orders";
import { outlets } from "@/services/outlets";
import { payments } from "@/services/payments";
import { pos } from "@/services/pos";
import { track, trackCheckout } from "@/services/product-analytics";
import { shifts } from "@/services/shifts";
import { support } from "@/services/support";

/**
 * Membungkus satu fungsi service dengan `useMutation` tanpa mengubah cara memanggilnya:
 * hasilnya fungsi dengan argumen sama yang mengembalikan hasil service (atau melempar galatnya).
 * Setelah sukses, kelompok query terkait dimuat ulang dan ditunggu, jadi daftar sudah segar saat promise selesai.
 * `background`: tidak ditunggu, untuk aksi yang hasilnya harus segera tampil (mis. QR pembayaran).
 */
function useWrite<A extends unknown[], R>(write: (...args: A) => Promise<R>, group: InvalidationGroup, background = false) {
  const { mutateAsync } = useMutation({
    mutationFn: (args: A) => write(...args),
    onSuccess: () => {
      const done = invalidateGroup(group);
      return background ? undefined : done;
    },
  });
  return useCallback((...args: A) => mutateAsync(args), [mutateAsync]);
}

/** Aksi tulis katalog POS (kategori, produk, foto, stok). */
export function useCatalogWrites() {
  return {
    createCategory: useWrite((...a: Parameters<typeof pos.createCategory>) => pos.createCategory(...a), "catalog"),
    renameCategory: useWrite((...a: Parameters<typeof pos.renameCategory>) => pos.renameCategory(...a), "catalog"),
    deleteCategory: useWrite((...a: Parameters<typeof pos.deleteCategory>) => pos.deleteCategory(...a), "catalog"),
    createProduct: useWrite((...a: Parameters<typeof pos.createProduct>) => pos.createProduct(...a), "catalog"),
    updateProduct: useWrite((...a: Parameters<typeof pos.updateProduct>) => pos.updateProduct(...a), "catalog"),
    deleteProduct: useWrite((...a: Parameters<typeof pos.deleteProduct>) => pos.deleteProduct(...a), "catalog"),
    setProductStatus: useWrite((...a: Parameters<typeof pos.setProductStatus>) => pos.setProductStatus(...a), "catalog"),
    uploadImage: useWrite((...a: Parameters<typeof pos.uploadImage>) => pos.uploadImage(...a), "catalog"),
    deleteImage: useWrite((...a: Parameters<typeof pos.deleteImage>) => pos.deleteImage(...a), "catalog"),
    changeStock: useWrite((...a: Parameters<typeof pos.changeStock>) => pos.changeStock(...a), "catalog"),
    copyCatalog: useWrite((...a: Parameters<typeof pos.copyCatalog>) => pos.copyCatalog(...a), "catalog"),
  };
}

/** Aksi tulis akun kasir. */
export function useCashierWrites() {
  return {
    create: useWrite((...a: Parameters<typeof cashiers.create>) => cashiers.create(...a), "cashiers"),
    rename: useWrite((...a: Parameters<typeof cashiers.rename>) => cashiers.rename(...a), "cashiers"),
    move: useWrite((...a: Parameters<typeof cashiers.move>) => cashiers.move(...a), "cashiers"),
    setDiscountLimit: useWrite((...a: Parameters<typeof cashiers.setDiscountLimit>) => cashiers.setDiscountLimit(...a), "cashiers"),
    resetPassword: useWrite((...a: Parameters<typeof cashiers.resetPassword>) => cashiers.resetPassword(...a), "cashiers"),
    setStatus: useWrite((...a: Parameters<typeof cashiers.setStatus>) => cashiers.setStatus(...a), "cashiers"),
  };
}

/** Aksi tulis order (checkout, batal, buka kembali, refund). Memengaruhi stok, laporan, dan transaksi. */
export function useOrderWrites() {
  return {
    checkoutCash: useWrite((...a: Parameters<typeof orders.checkoutCash>) => trackCheckout("CASH", orders.checkoutCash(...a)), "sales"),
    checkoutQris: useWrite((...a: Parameters<typeof orders.checkoutQris>) => trackCheckout("QRIS", orders.checkoutQris(...a)), "sales"),
    checkoutCpm: useWrite((...a: Parameters<typeof orders.checkoutCpm>) => trackCheckout("CPM", orders.checkoutCpm(...a)), "sales", true),
    cancel: useWrite((...a: Parameters<typeof orders.cancel>) => orders.cancel(...a), "sales"),
    reopen: useWrite((...a: Parameters<typeof orders.reopen>) => orders.reopen(...a), "sales"),
    refund: useWrite((...a: Parameters<typeof orders.refund>) => orders.refund(...a), "sales"),
  };
}

/** Aksi tulis pembayaran QRIS. Daftar dimuat ulang di belakang layar agar QR dan status tidak tertunda. */
export function usePaymentWrites() {
  return {
    create: useWrite((...a: Parameters<typeof payments.create>) => payments.create(...a), "sales", true),
    createCpm: useWrite((...a: Parameters<typeof payments.createCpm>) => payments.createCpm(...a), "sales", true),
    cancel: useWrite((...a: Parameters<typeof payments.cancel>) => payments.cancel(...a), "sales", true),
    inquiry: useWrite((...a: Parameters<typeof payments.inquiry>) => payments.inquiry(...a), "sales", true),
  };
}

/** Konfirmasi OTP perubahan outlet. Langkah minta dan kirim ulang kode belum mengubah data. */
export function useOutletWrites() {
  return { confirm: useWrite((...a: Parameters<typeof outlets.confirm>) => outlets.confirm(...a), "outlets", true) };
}

/** Aktif/nonaktif modul POS memengaruhi katalog dan akun kasir. */
export function usePosModuleWrites() {
  return {
    activate: useWrite(async () => {
      const result = await pos.activate();
      track("pos_activated");
      return result;
    }, "posModule", true),
    deactivate: useWrite(() => pos.deactivate(), "posModule", true),
  };
}

/** Tanda baca notifikasi; lencana di Beranda ikut diperbarui. */
export function useNotificationWrites() {
  return {
    read: useWrite((...a: Parameters<typeof notifications.read>) => notifications.read(...a), "inbox", true),
    readAll: useWrite(() => notifications.readAll(), "inbox", true),
  };
}

/** Pengaduan ke Merchant Care. */
export function useSupportWrites() {
  return {
    create: useWrite((...a: Parameters<typeof support.create>) => support.create(...a), "support", true),
    reply: useWrite((...a: Parameters<typeof support.reply>) => support.reply(...a), "support"),
  };
}

/** Buka dan tutup shift kasir. */
export function useShiftWrites() {
  return {
    open: useWrite((...a: Parameters<typeof shifts.open>) => shifts.open(...a), "shifts"),
    close: useWrite((...a: Parameters<typeof shifts.close>) => shifts.close(...a), "shifts"),
  };
}
