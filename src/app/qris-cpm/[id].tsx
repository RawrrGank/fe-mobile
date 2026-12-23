import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect } from "react";

import { StatusText } from "@/components/payments/status-text";
import { AppText, Button, ErrorView, LoadingView, Notice, Screen } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { rupiah } from "@/lib/format";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { cpmAttempt } from "@/services/cpm-attempt";
import { ApiError, useMock } from "@/services/http";
import { payments } from "@/services/payments";
import { isCashier, useSession } from "@/store/session-store";

export default function CpmStatus() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useSession((state) => state.user);
  const focused = useIsFocused();
  const cashier = isCashier(user);
  const userId = user?.id;
  const loadAttempt = useCallback(() => !useMock && userId ? cpmAttempt.read(userId) : Promise.resolve(null), [userId]);
  const { value: attempt } = usePaymentRequest(loadAttempt);
  const result = useQuery({
    queryKey: ["cpm-payment", user?.id, id],
    queryFn: () => payments.detail(id),
    enabled: !!user && !!id && focused && user.merchantAccess !== false && !user.mustChangePassword,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
    refetchInterval: (query) => focused && (query.state.data?.status === "PENDING" || (!query.state.data && attempt?.id === id)) ? 3_000 : false,
  });
  const item = result.data;
  useEffect(() => {
    if (item?.qrMode === "CPM" && item.status !== "PENDING" && userId && attempt?.id === id) {
      void cpmAttempt.clear(userId, id).catch(() => undefined);
    }
  }, [attempt, id, item, userId]);

  if (!user) return <Redirect href="/login" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  const back = () => {
    if (router.canGoBack()) router.back();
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
              onPress={() => router.replace({ pathname: "/qris-cpm", params: { resume: id } })} />
          ) : null}
        </>
      ) : (
        <ErrorView message={result.isError ? errorMessage(result.error) : "Pembayaran QRIS CPM tidak ditemukan."} onRetry={() => void result.refetch()} />
      )}
    </Screen>
  );
}
