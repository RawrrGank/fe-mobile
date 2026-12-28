import { useState } from "react";

import { daysIn, oldestDate, shortRange } from "@/components/reports/period";
import { AppText, BottomSheet, Button, RangeCalendar } from "@/components/ui";
import { wibDay } from "@/lib/format";
import { colors } from "@/theme";

type DateRange = { dateFrom: string; dateTo: string };

/** Rentang tanggal bebas (WIB), paling jauh 6 bulan ke belakang (BC-39). Dipasang hanya selama terbuka. */
export function DateRangeSheet({ value, onClose, onChange }: { value: DateRange | null; onClose: () => void; onChange: (range: DateRange) => void }) {
  const [draft, setDraft] = useState<{ dateFrom: string; dateTo: string | null } | null>(value);
  const chosen = draft && { dateFrom: draft.dateFrom, dateTo: draft.dateTo ?? draft.dateFrom };
  return (
    <BottomSheet visible onClose={onClose} title="Pilih tanggal">
      <RangeCalendar value={draft} min={oldestDate()} max={wibDay(new Date())} onChange={setDraft} />
      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">
        {!chosen ? "Ketuk tanggal awal. Paling jauh 6 bulan ke belakang."
          : draft?.dateTo ? `${shortRange(chosen)} · ${daysIn(chosen)} hari`
            : `Mulai ${shortRange(chosen)}. Ketuk tanggal akhir, atau terapkan untuk satu hari.`}
      </AppText>
      <Button title="Terapkan" disabled={!chosen} onPress={() => { if (chosen) { onChange(chosen); onClose(); } }} testID="btn-apply-range" />
    </BottomSheet>
  );
}
