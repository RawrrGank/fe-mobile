import { mockSettlements } from "@/mocks/settlements";
import type { Outlet, Payment, Settlement } from "@/types";
import { useMock } from "./http";

export type SettlementDetail = Settlement & { payments: Payment[] };
export type SettlementHistory = {
  items: SettlementDetail[];
  outlets: Outlet[];
  accountMasked: string;
  hours: readonly number[];
  next: number;
  pendingCount: number;
  pendingAmount: number;
};

export type SettlementService = {
  list: (outletId: string, now?: Date) => Promise<SettlementHistory | null>;
};

export const settlements: SettlementService = useMock ? mockSettlements : {
  // TODO(BE): daftar dan jadwal settlement menunggu kontrak backend.
  list: async () => null,
};
