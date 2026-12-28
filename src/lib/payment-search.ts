import { rupiah } from "./format";

/** Batas nominal QRIS; angka di atasnya dianggap nomor referensi. */
const MAX_AMOUNT = 10_000_000;
export const MIN_REFERENCE_LENGTH = 4;

export type PaymentSearch =
  | { kind: "amount"; amount: number }
  /** UUID utuh: dibuka langsung lewat `GET /payments/{id}` */
  | { kind: "id"; id: string }
  | { kind: "reference"; reference: string };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const AMOUNT = /^(?:\d{1,3}(?:[.,]\d{3})+|\d+)$/;

/**
 * Menebak maksud isian pencarian: "45000", "45.000", atau "Rp 45.000" = nominal persis;
 * UUID = ID transaksi; selain itu nomor referensi. `null` bila kosong atau terlalu pendek.
 */
export function parsePaymentSearch(raw: string): PaymentSearch | null {
  const text = raw.trim();
  if (UUID.test(text)) return { kind: "id", id: text.toLowerCase() };
  const withoutPrefix = text.replace(/^rp\.?\s*/i, "");
  // Nol di depan bukan nominal, mis. nomor referensi "004512".
  if (AMOUNT.test(withoutPrefix) && !withoutPrefix.startsWith("0")) {
    const amount = Number(withoutPrefix.replace(/[.,]/g, ""));
    if (amount <= MAX_AMOUNT) return { kind: "amount", amount };
  }
  return text.length >= MIN_REFERENCE_LENGTH ? { kind: "reference", reference: text } : null;
}

export const searchLabel = (search: PaymentSearch) =>
  search.kind === "amount" ? rupiah(search.amount) : search.kind === "id" ? "ID transaksi ini" : `"${search.reference}"`;
