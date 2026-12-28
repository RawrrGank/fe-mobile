import type { BusinessScale, MonthlyTurnover } from "@/types";

import { rupiah, wibDay } from "./format";

export type MdrScale = "MIKRO" | "KECIL" | "MENENGAH";
/** Tarif dalam persen, berlaku untuk seluruh nominal transaksi (QR-08). */
export type MdrTariff = { scale: MdrScale; thresholdAmount: number; belowRate: number; aboveRate: number; effectiveFrom: string };

export const MDR_SCALES: MdrScale[] = ["MIKRO", "KECIL", "MENENGAH"];
export const mdrScaleLabel: Record<MdrScale, string> = { MIKRO: "Usaha mikro", KECIL: "Usaha kecil", MENENGAH: "Usaha menengah" };

/** Sama dengan TURNOVER_BRACKETS di backend; verifikator bisa menetapkan skala lain. */
const TURNOVER_SCALE: Record<MonthlyTurnover, MdrScale> = {
  UP_TO_5JT: "MIKRO",
  "5JT_TO_50JT": "MIKRO",
  "50JT_TO_167JT": "MIKRO",
  "167JT_TO_1250JT": "KECIL",
  "1250JT_TO_4170JT": "MENENGAH",
};
/** Usaha besar (UBE) di luar cakupan QR-08, jadi tidak punya tarif sendiri. */
const PROTOTYPE_SCALE: Partial<Record<BusinessScale, MdrScale>> = { UMI: "MIKRO", UKE: "KECIL", UME: "MENENGAH" };

export function mdrScaleOf({ turnover, businessScale }: { turnover?: MonthlyTurnover | null; businessScale?: BusinessScale | null }) {
  return (turnover && TURNOVER_SCALE[turnover]) || (businessScale && PROTOTYPE_SCALE[businessScale]) || undefined;
}

/** Tarif yang berlaku hari ini (WIB, BC-41). Daftar server juga bisa memuat tarif lama dan yang akan datang. */
export function currentTariff(tariffs: MdrTariff[], scale: MdrScale, now = new Date()) {
  const today = wibDay(now);
  return tariffs
    .filter((tariff) => tariff.scale === scale && tariff.effectiveFrom <= today)
    .reduce<MdrTariff | undefined>((latest, tariff) => (!latest || tariff.effectiveFrom > latest.effectiveFrom ? tariff : latest), undefined);
}

export const ratePercent = (rate: number) => `${rate.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;

export function tariffLines({ thresholdAmount, belowRate, aboveRate }: MdrTariff) {
  return [
    { label: `Sampai ${rupiah(thresholdAmount)}`, value: ratePercent(belowRate) },
    { label: `Di atas ${rupiah(thresholdAmount)}`, value: ratePercent(aboveRate) },
  ];
}
