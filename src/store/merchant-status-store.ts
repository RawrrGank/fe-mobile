import { create } from "zustand";

export const useMerchantStatus = create<{ status?: "ACTIVE" | "SUSPENDED"; businessName?: string }>(() => ({}));
export const suspendedMessage = "Merchant ditangguhkan. Data usaha tetap bisa dilihat.";
