import { useApiQuery } from "@/hooks/use-api-query";
import { account } from "@/services/account";
import { useMock } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { useAuthStore, withSession } from "@/store/session-store";

/** Data referensi jarang berubah; tidak perlu dimuat ulang tiap layar dibuka. */
const options = (enabled: boolean) => ({ enabled, staleTime: 5 * 60_000 });

/** Di demo, sebagian layar dibuka sebelum ada sesi; selain itu permintaan lewat token sesi. */
function authorized<T>(load: (token: string) => Promise<T>) {
  return useMock && !useAuthStore.getState().token ? load("") : withSession(load);
}

export const useCategories = (enabled = true) =>
  useApiQuery(["reference", "categories"], () => authorized(onboarding.categories), options(enabled));

export const useCities = (enabled = true) =>
  useApiQuery(["reference", "cities"], () => authorized(onboarding.cities), options(enabled));

export const useMdrTariffs = () =>
  useApiQuery(["reference", "mdr-tariffs"], () => authorized(onboarding.mdrTariffs), options(true));

export const useMerchant = (enabled = true) => useApiQuery(["account", "merchant"], () => account.merchant(), { enabled });
