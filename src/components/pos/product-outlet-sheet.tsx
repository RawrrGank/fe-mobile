import { AppText, BottomSheet, Button, SheetOption } from "@/components/ui";
import { MAX_PRODUCT_OUTLETS } from "@/constants/pos";
import type { Outlet } from "@/types";

type Props = {
  catalogueOutlet: Outlet;
  outlets: Outlet[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  onClose: () => void;
};

export function ProductOutletSheet({ catalogueOutlet, outlets, selectedIds, onChange, onClose }: Props) {
  return (
    <BottomSheet visible title="Outlet tambahan" onClose={onClose}>
      <AppText variant="caption">
        Produk dibuat di {catalogueOutlet.name} dan outlet tambahan yang kamu pilih. Maksimal {MAX_PRODUCT_OUTLETS} outlet per penyimpanan.
      </AppText>
      {outlets.map((outlet) => {
        const selected = selectedIds.includes(outlet.id);
        return (
          <SheetOption key={outlet.id} label={outlet.status === "INACTIVE" ? `${outlet.name} (Nonaktif)` : outlet.name}
            selected={selected} disabled={!selected && selectedIds.length >= MAX_PRODUCT_OUTLETS - 1}
            onPress={() => onChange(selected ? selectedIds.filter((id) => id !== outlet.id) : [...selectedIds, outlet.id])} />
        );
      })}
      <Button title="Selesai" onPress={onClose} />
    </BottomSheet>
  );
}
