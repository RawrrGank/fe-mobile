import { useState } from "react";

import { BottomSheet, Button, Card, FilterDropdown, SelectField, TextField } from "@/components/ui";
import { RANGE_OPTIONS, rangeLabel, type RangeKey } from "@/lib/date-range";
import { ddmmyyyyToIso, isoToDdmmyyyy, maskDate, wibDay } from "@/lib/format";

type Dates = { dateFrom: string; dateTo: string };
export type OrderDateFilterValue = RangeKey | "all" | Dates;

const options = [
  ...RANGE_OPTIONS,
  { value: "custom", label: "Rentang tanggal" },
  { value: "all", label: "Semua tanggal" },
];

function validDate(value: string) {
  const iso = ddmmyyyyToIso(value);
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : "";
}

function sixMonthsFrom(iso: string) {
  const date = new Date(`${iso}T00:00:00Z`);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 6);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function OrderDateFilter({ value, onChange, chip }: {
  value: OrderDateFilterValue;
  onChange: (value: OrderDateFilterValue) => void;
  /** gaya pill putih dengan panah ("Hari ini ▾") yang membuka dropdown pilihan */
  chip?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [errors, setErrors] = useState<{ from?: string; to?: string }>({});
  const custom = typeof value !== "string" ? value : undefined;
  const choice = typeof value === "string" ? value : "custom";

  function choose(next: string) {
    if (chip && next !== "custom") setOpen(false);
    setEditing(next === "custom");
    if (next === "custom") {
      const today = wibDay(new Date());
      setFrom(isoToDdmmyyyy(custom?.dateFrom ?? today));
      setTo(isoToDdmmyyyy(custom?.dateTo ?? today));
      setErrors({});
    } else {
      const preset = RANGE_OPTIONS.find((option) => option.value === next);
      onChange(preset?.value ?? "all");
    }
  }

  function apply() {
    const dateFrom = validDate(from);
    const dateTo = validDate(to);
    const today = wibDay(new Date());
    if (!dateFrom || !dateTo) {
      setErrors({
        from: dateFrom ? undefined : "Masukkan tanggal awal yang valid.",
        to: dateTo ? undefined : "Masukkan tanggal akhir yang valid.",
      });
      return;
    }
    if (dateTo < dateFrom || dateTo > today || dateTo > sixMonthsFrom(dateFrom)) {
      setErrors({ to: dateTo < dateFrom ? "Tanggal akhir harus sama atau setelah tanggal awal."
        : dateTo > today ? "Tanggal akhir tidak boleh melebihi hari ini." : "Rentang maksimal 6 bulan." });
      return;
    }
    onChange({ dateFrom, dateTo });
    setEditing(false);
    setOpen(false);
  }

  if (chip) {
    const close = () => { setOpen(false); setEditing(false); };
    const label = custom ? rangeLabel(custom) : options.find((option) => option.value === choice)?.label ?? "Hari ini";
    return <>
      <FilterDropdown label={label} testID="chip-date-filter" menuLabel="Tanggal transaksi" value={choice}
        options={options.map((option) => option.value === "custom" && custom ? { ...option, label: rangeLabel(custom) } : option)}
        open={open && !editing} onOpenChange={(next) => { if (next) setEditing(false); setOpen(next); }}
        onChange={(next) => { if (next === "custom") setOpen(true); choose(next); }} />
      <BottomSheet visible={open && editing} onClose={close} title="Rentang tanggal">
        <TextField label="Tanggal awal (DD/MM/YYYY)" value={from} keyboardType="number-pad" error={errors.from}
          onChangeText={(text) => { setFrom(maskDate(text)); setErrors({}); }} />
        <TextField label="Tanggal akhir (DD/MM/YYYY)" value={to} keyboardType="number-pad" error={errors.to}
          onChangeText={(text) => { setTo(maskDate(text)); setErrors({}); }} />
        <Button title="Terapkan tanggal" onPress={apply} />
        <Button title="Batal" variant="outline" onPress={() => setEditing(false)} />
      </BottomSheet>
    </>;
  }

  return <>
    <SelectField label="Tanggal transaksi" value={editing ? "custom" : choice}
      options={options.map((option) => option.value === "custom" && custom ? { ...option, label: rangeLabel(custom) } : option)}
      onChange={choose} />
    {editing ? <Card>
      <TextField label="Tanggal awal (DD/MM/YYYY)" value={from} keyboardType="number-pad" error={errors.from}
        onChangeText={(text) => { setFrom(maskDate(text)); setErrors({}); }} />
      <TextField label="Tanggal akhir (DD/MM/YYYY)" value={to} keyboardType="number-pad" error={errors.to}
        onChangeText={(text) => { setTo(maskDate(text)); setErrors({}); }} />
      <Button title="Terapkan tanggal" onPress={apply} />
      <Button title="Batal" variant="outline" onPress={() => setEditing(false)} />
    </Card> : null}
  </>;
}
