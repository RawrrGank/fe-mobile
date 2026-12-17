import { ActivityIndicator } from "react-native";

import { AppText, Button, EmptyState, SelectField, SheetOption } from "@/components/ui";
import type { Outlet } from "@/types";

export function OutletSelect({
  items, value, onChange, allowAll, error, retry, label = "Outlet", disabled, inline,
}: {
  items?: Outlet[];
  value: string | null;
  onChange: (id: string | null) => void;
  allowAll?: boolean;
  error?: string;
  retry?: () => void;
  label?: string;
  disabled?: boolean;
  inline?: boolean;
}) {
  if (error) return <EmptyState title={error} action={retry ? <Button title="Coba lagi" onPress={retry} /> : undefined} />;
  if (!items) return <ActivityIndicator accessibilityLabel="Memuat outlet" />;
  if (!items.length) return <EmptyState title="Outlet belum tersedia" />;
  const selected = value ?? (allowAll ? "all" : "");
  const options = [
    ...(allowAll ? [{ value: "all", label: "Semua outlet" }] : []),
    ...items.map((outlet) => ({
      value: outlet.id,
      label: `${outlet.name}${outlet.status === "INACTIVE" ? " (Nonaktif)" : ""}`,
    })),
  ];
  const change = (id: string) => onChange(id === "all" ? null : id);

  if (inline) return <>
    <AppText variant="caption">{label}</AppText>
    {options.map((option) => (
      <SheetOption key={option.value} label={option.label} selected={option.value === selected}
        disabled={disabled} onPress={() => change(option.value)} />
    ))}
  </>;

  return <SelectField label={label} value={selected} options={options} disabled={disabled} onChange={change} />;
}
