import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { StatusText } from "@/components/payments/status-text";
import { AppText, Button, ErrorView, LoadingView, Notice, Screen } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { rupiah } from "@/lib/format";
import { useApiQuery } from "@/hooks/use-api-query";
import { cpmAttempt } from "@/services/cpm-attempt";
import { ApiError, useMock } from "@/services/http";
import { payments } from "@/services/payments";
import { discountAmount } from "@/services/orders";
import { cartTotals, useCart } from "@/store/cart-store";
import { isCashier, useAuthStore } from "@/store/session-store";

export default function CpmStatus() {
  const { id, fromCart } = useLocalSearchParams<{ id: string; fromCart?: string }>();
  const user = useAuthStore((state) => state.user);
  const focused = useIsFocused();
  const cashier = isCashier(user);
  const userId = user?.id;
  const { value: attempt } = useApiQuery(["cpm-attempt", userId], () => !useMock && userId ? cpmAttempt.read(userId) : Promise.resolve(null));
  const result = useQuery({
    queryKey: ["cpm-payment", user?.id, id],
    queryFn: () => payments.detail(id),
    enabled: !!user && !!id && focused && user.merchantAccess !== false && !user.mustChangePassword,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
    refetchInterval: (query) => focused && (query.state.data?.status === "PENDING" || (!query.state.data && attempt?.id === id)) ? 3_000 : false,
  });
  const item = result.data;
  const queryClient = useQueryClient();
  const finished = item?.qrMode === "CPM" && item.status !== "PENDING";
  const paidFromCart = fromCart === "1" && finished && item.status === "SUCCESS";
  const paidAmount = item?.amount;
  // Pindai QR dari checkout tidak membuat order, jadi keranjang dikosongkan di sini.
  // Nominal dicocokkan agar keranjang yang sudah diubah selama menunggu tidak ikut terhapus.
  useEffect(() => {
    if (!paidFromCart) return;
    const { items, discount, clear } = useCart.getState();
    const { gross } = cartTotals(items);
    if (gross - discountAmount(gross, discount) === paidAmount) clear();
  }, [paidFromCart, paidAmount]);
  // Status akhir: percobaan dibersihkan, lalu Pemilik pindah ke Detail Transaksi. Kasir tidak punya akses ke sana.
  useEffect(() => {
    if (!finished || !userId) return;
    void cpmAttempt.clear(userId, id).then(() => {
      queryClient.setQueryData<{ id: string } | null>(["cpm-attempt", userId], (old) => (old?.id === id ? null : old));
      if (cashier || !focused) return;
      // Cache detail yang masih PENDING akan memantulkan kembali ke layar ini.
      queryClient.removeQueries({ queryKey: ["payments", "detail", id] });
      router.replace({ pathname: "/transactions/[id]", params: { id } });
    }).catch(() => undefined);
  }, [cashier, finished, focused, id, queryClient, userId]);

  if (!user) return <Redirect href="/login" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  const back = () => {
    // Keranjang sudah kosong: langsung ke katalog, bukan ke checkout.
    if (paidFromCart) router.dismissTo({ pathname: "/kasir", params: { view: "catalog" } });
    else if (router.canGoBack()) router.back();
    else router.replace(cashier ? "/kasir" : "/transactions");
  };
  return (
    <Screen title="Pembayaran QRIS" back={back}>
      {item?.qrMode === "CPM" ? (
        <>
          <AppText variant="h2">{rupiah(item.amount)}</AppText>
          <StatusText status={item.status} />
          <AppText>{item.outlet?.name}</AppText>
          <AppText variant="small" selectable>{item.referenceNo ?? item.partnerReferenceNo ?? item.id}</AppText>
          {item.status === "PENDING" ? (
            <Notice tone="warn">Pembayaran sedang dikonfirmasi. Tunggu sampai status berubah sebelum menagih ulang.</Notice>
          ) : <Button title="Selesai" onPress={back} />}
          {result.isError ? <Button title="Cek lagi" variant="outline" onPress={() => void result.refetch()} /> : null}
        </>
      ) : result.isPending && id ? <LoadingView /> : attempt?.id === id ? (
        <>
          <Notice tone="warn">Status pembayaran belum dapat dipastikan. Periksa aplikasi pelanggan sebelum melanjutkan.</Notice>
          <Button title="Cek status lagi" loading={result.isFetching} onPress={() => void result.refetch()} />
          {result.error instanceof ApiError && result.error.status === 404 ? (
            <Button title="Lanjutkan percobaan yang sama" variant="outline"
              onPress={() => router.replace({ pathname: "/qris-cpm", params: { resume: id, fromCart } })} />
          ) : null}
        </>
      ) : (
        <ErrorView message={result.isError ? errorMessage(result.error) : "Pembayaran QRIS CPM tidak ditemukan."} onRetry={() => void result.refetch()} />
      )}
    </Screen>
  );
}
