import { InfoRow } from "@/components/ui";
import { dateTime, rupiah, timeWib } from "@/lib/format";
import type { Shift } from "@/services/shifts";
import { colors } from "@/theme";

/** Dana bertanda: "Pas", "Lebih Rp5.000", "Kurang Rp5.000". */
export const differenceLabel = (difference: number) =>
  difference === 0 ? "Pas" : `${difference > 0 ? "Lebih" : "Kurang"} ${rupiah(Math.abs(difference))}`;
export const differenceColor = (difference: number) => (difference === 0 ? colors.success : difference > 0 ? colors.warning : colors.danger);

export const shiftPeriod = (shift: Shift) =>
  shift.closedAt ? `${dateTime(shift.openedAt).replace(" WIB", "")} – ${timeWib(shift.closedAt)} WIB` : `Sejak ${dateTime(shift.openedAt)}`;

/** Rincian uang laci: modal + tunai − refund = seharusnya. */
export function ShiftSummary({ shift }: { shift: Shift }) {
  return (
    <>
      <InfoRow label="Modal awal" value={rupiah(shift.openingCash)} />
      <InfoRow label={`Penjualan tunai (${shift.cash.count})`} value={rupiah(shift.cash.amount)} />
      {shift.cashRefund.count ? <InfoRow label={`Refund tunai (${shift.cashRefund.count})`} value={`−${rupiah(shift.cashRefund.amount)}`} /> : null}
      <InfoRow label="Uang seharusnya di laci" value={rupiah(shift.expectedCash)} strong />
      <InfoRow label={`QRIS (${shift.qris.count}), tidak masuk laci`} value={rupiah(shift.qris.amount)} last />
    </>
  );
}

/** Rekap teks untuk dikirim ke pemilik. */
export function shiftText(shift: Shift) {
  return [
    `Rekap shift · ${shift.outlet.name}`,
    `Kasir: ${shift.cashierName}`,
    shiftPeriod(shift),
    "------------------------------",
    `Modal awal: ${rupiah(shift.openingCash)}`,
    `Penjualan tunai (${shift.cash.count}): ${rupiah(shift.cash.amount)}`,
    shift.cashRefund.count ? `Refund tunai (${shift.cashRefund.count}): -${rupiah(shift.cashRefund.amount)}` : null,
    `Seharusnya di laci: ${rupiah(shift.expectedCash)}`,
    shift.countedCash != null ? `Uang dihitung: ${rupiah(shift.countedCash)}` : null,
    shift.difference != null ? `Selisih: ${differenceLabel(shift.difference)}` : null,
    shift.note ? `Catatan: ${shift.note}` : null,
    `QRIS (${shift.qris.count}): ${rupiah(shift.qris.amount)}`,
  ].filter((line) => line != null).join("\n");
}
