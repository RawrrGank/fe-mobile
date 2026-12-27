/** Kontrak antara layar QRIS dan isi tab. Header, tab, dan tombol Back dipegang layar QRIS. */
export type QrisTabPanel = {
  active: boolean;
  outletId: string | null;
  onOutletChange: (id: string) => void;
};
