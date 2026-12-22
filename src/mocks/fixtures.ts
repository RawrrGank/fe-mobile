import type { Address, MerchantCategory, Outlet, Payment, SettlementAccount } from "@/types";

/**
 * Dummy data for UI slicing. Copied from the wireframe/prototype so the screens look real.
 */

/** Data rekening BNI yang "terdaftar" (dipakai langkah 1 dan alur No. HP beda). */
export const DUMMY_ACCOUNT = {
  holderName: "RINA LESTARI",
  /** No. HP yang terdaftar di rekening (tanpa +62). Nomor lain → "No. HP beda dengan data rekening" */
  registeredPhone: "81234567890",
  ktp: { nik: "3174054508910002", name: "RINA LESTARI" },
  ktpAddress: {
    street: "Jl. Tebet Raya No. 12",
    province: "DKI Jakarta",
    city: "Jakarta Selatan",
    district: "Tebet",
    village: "Tebet Barat",
    postalCode: "12810",
  } satisfies Address,
};

export const CATEGORIES: MerchantCategory[] = [
  { name: "Toko Permen, Kacang & Makanan Manis", mcc: "5441" },
  { name: "Toko Makanan & Minimarket", mcc: "5499" },
  { name: "Restoran & Rumah Makan", mcc: "5812" },
  { name: "Kafe, Kedai Kopi & Minuman", mcc: "5814" },
  { name: "Toko Hewan, Makanan & Perlengkapan Hewan", mcc: "5995" },
  { name: "Toko Pakaian & Aksesori", mcc: "5651" },
  { name: "Salon & Barbershop", mcc: "7230" },
  { name: "Bengkel Kendaraan", mcc: "7538" },
];

export const REGIONS = {
  province: ["DKI Jakarta", "Jawa Barat", "Banten"],
  city: ["Jakarta Selatan", "Jakarta Barat", "Jakarta Pusat", "Kota Bandung", "Kabupaten Bandung"],
  district: ["Tebet", "Setiabudi", "Grogol Petamburan"],
  village: ["Tebet Barat", "Tebet Timur", "Tomang"],
};

export const SETTLEMENT_ACCOUNTS: SettlementAccount[] = [
  { id: "account-1", accountNumberMasked: "••8812", holderName: DUMMY_ACCOUNT.holderName, status: "ACTIVE" },
  { id: "account-2", accountNumberMasked: "••9074", holderName: DUMMY_ACCOUNT.holderName, status: "ACTIVE" },
];

export const OUTLETS: Outlet[] = [
  { id: "o1", name: "Kopi Senja – Tebet", displayNameQris: "KOPI SENJA TEBET", nmid: "ID1026034471823", address: "Jl. Tebet Raya 12" },
  { id: "o2", name: "Kopi Senja – Kemang", displayNameQris: "KOPI SENJA KEMANG", nmid: "ID1026034471907", address: "Jl. Kemang Raya 10" },
].map((outlet, index) => ({
  ...outlet,
  code: `k7q2-0${index + 1}`,
  cityCode: "3174",
  cityName: "Jakarta Selatan",
  status: "ACTIVE",
  isPrimary: index === 0,
  settlementAccount: SETTLEMENT_ACCOUNTS[index],
  cashierCount: 0,
  createdAt: "2025-01-01T00:00:00+07:00",
}));

export const SETTLEMENT_WINDOWS = [8, 11, 14, 17, 20];
export const SETTLEMENT_ACCOUNT = SETTLEMENT_ACCOUNTS[0].accountNumberMasked;

const ISSUERS = ["wondr by BNI", "BCA mobile", "GoPay", "OVO", "DANA", "ShopeePay", "Livin' by Mandiri"];
const PAYERS = ["Andi Surandi", "Liliana Sari", "Budi Hartono", "Maya Putri", "Rizky Ananda", "Citra Dewi", "Fajar Nugroho"];
const AMOUNTS = [22000, 45000, 18000, 120000, 35000, 64000, 25000, 320000, 15000, 88000];

/** 7 days of transactions, newest first, timed relative to "now". */
export function buildPayments(now = Date.now()): Payment[] {
  const list: Payment[] = [];
  let k = 0;
  for (let day = 0; day < 7; day++) {
    const count = day === 0 ? 8 : 5 + (day % 3);
    for (let j = 0; j < count; j++) {
      const t = new Date(now);
      if (day === 0) t.setTime(now - (j * 41 + 9) * 60_000);
      else {
        t.setDate(t.getDate() - day);
        t.setHours(8, 0, 0, 0);
        t.setTime(t.getTime() + (j * 97 + day * 9) * 60_000);
      }
      const ok = (k + 3) % 11 !== 0;
      list.push({
        id: `TRX${k}`,
        outletId: OUTLETS[k % OUTLETS.length].id,
        source: k % 2 ? "DYNAMIC_MANUAL" : "STATIC_QR",
        status: ok ? "SUCCESS" : "EXPIRED",
        amount: AMOUNTS[k % AMOUNTS.length],
        payer: ok ? { name: PAYERS[k % PAYERS.length], issuer: ISSUERS[k % ISSUERS.length] } : null,
        createdAt: t.toISOString(),
      });
      k++;
    }
  }
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
