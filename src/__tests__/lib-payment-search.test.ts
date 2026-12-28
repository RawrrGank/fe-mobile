import { parsePaymentSearch } from "@/lib/payment-search";

describe("parsePaymentSearch", () => {
  it.each([["45000", 45_000], ["45.000", 45_000], ["Rp 45.000", 45_000], ["rp1,250,000", 1_250_000], [" 10000000 ", 10_000_000], ["5", 5]])("%p adalah nominal", (raw, amount) => {
    expect(parsePaymentSearch(raw)).toEqual({ kind: "amount", amount });
  });

  it.each(["DEMO-REF-1", "628112345678", "004512", "10000001", "45.00"])("%p adalah nomor referensi", (raw) => {
    expect(parsePaymentSearch(raw)).toEqual({ kind: "reference", reference: raw });
  });

  it("UUID utuh adalah ID transaksi", () => {
    const id = "3F2504E0-4F89-41D3-9A0C-0305E82C3301";
    expect(parsePaymentSearch(id)).toEqual({ kind: "id", id: id.toLowerCase() });
  });

  it.each(["", "   ", "ab", "Rp", "0"])("%p belum bisa dicari", (raw) => expect(parsePaymentSearch(raw)).toBeNull());
});
