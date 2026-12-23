import { useMutation } from "@tanstack/react-query";
import { useCallback } from "react";

import { invalidateGroup, type InvalidationGroup } from "@/lib/query-client";
import { cashiers } from "@/services/cashiers";
import { orders } from "@/services/orders";
import { pos } from "@/services/pos";

/**
 * Membungkus satu fungsi service dengan `useMutation` tanpa mengubah cara memanggilnya:
 * hasilnya fungsi dengan argumen sama yang mengembalikan hasil service (atau melempar galatnya).
 * Setelah sukses, kelompok query terkait dimuat ulang dan ditunggu, jadi daftar sudah segar saat promise selesai.
 */
function useWrite<A extends unknown[], R>(write: (...args: A) => Promise<R>, group: InvalidationGroup) {
  const { mutateAsync } = useMutation({
    mutationFn: (args: A) => write(...args),
    onSuccess: () => invalidateGroup(group),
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
    resetPassword: useWrite((...a: Parameters<typeof cashiers.resetPassword>) => cashiers.resetPassword(...a), "cashiers"),
    setStatus: useWrite((...a: Parameters<typeof cashiers.setStatus>) => cashiers.setStatus(...a), "cashiers"),
  };
}

/** Aksi tulis order (checkout, batal, buka kembali, refund). Memengaruhi stok, laporan, dan transaksi. */
export function useOrderWrites() {
  return {
    checkoutCash: useWrite((...a: Parameters<typeof orders.checkoutCash>) => orders.checkoutCash(...a), "sales"),
    checkoutQris: useWrite((...a: Parameters<typeof orders.checkoutQris>) => orders.checkoutQris(...a), "sales"),
    cancel: useWrite((...a: Parameters<typeof orders.cancel>) => orders.cancel(...a), "sales"),
    reopen: useWrite((...a: Parameters<typeof orders.reopen>) => orders.reopen(...a), "sales"),
    refund: useWrite((...a: Parameters<typeof orders.refund>) => orders.refund(...a), "sales"),
  };
}
