import type { Address, MerchantCategory, Outlet, Payment, Settlement } from "@/types";

/**
 * Dummy data for UI slicing. Copied from the wireframe/prototype so the screens look real.
 * TODO(integrasi): ganti dengan data dari backend.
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
  city: ["Jakarta Selatan", "Jakarta Barat", "Jakarta Pusat"],
  district: ["Tebet", "Setiabudi", "Grogol Petamburan"],
  village: ["Tebet Barat", "Tebet Timur", "Tomang"],
};

export const OUTLETS: Outlet[] = [
  { id: "o1", name: "Kopi Senja – Tebet", nmid: "ID1026034471823" },
  { id: "o2", name: "Kopi Senja – Kemang", nmid: "ID1026034471907" },
];

export const SETTLEMENT_WINDOWS = [8, 11, 14, 17, 20];
export const SETTLEMENT_ACCOUNT = "••8812";
export const UNREAD_NOTIFICATIONS = 2;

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

const fee = (a: number) => (a <= 500_000 ? 0 : Math.round(a * 0.003));

/** Groups successful payments into the 5 daily settlement windows (like the prototype). */
export function buildSettlements(payments: Payment[], now = Date.now()): Settlement[] {
  const ok = payments.filter((p) => p.status === "SUCCESS");
  const out: Settlement[] = [];
  for (let day = 6; day >= 0; day--) {
    SETTLEMENT_WINDOWS.forEach((h, w) => {
      const at = new Date(now);
      at.setDate(at.getDate() - day);
      at.setHours(h, 0, 0, 0);
      if (at.getTime() > now) return;
      const from = new Date(at);
      from.setHours(w === 0 ? -4 : SETTLEMENT_WINDOWS[w - 1], 0, 0, 0);
      const inside = ok.filter((p) => {
        const t = new Date(p.createdAt).getTime();
        return t >= from.getTime() && t < at.getTime();
      });
      if (!inside.length) return;
      const gross = inside.reduce((s, p) => s + p.amount, 0);
      const mdr = inside.reduce((s, p) => s + fee(p.amount), 0);
      out.push({
        id: `STL${at.getTime()}`,
        settledAt: at.toISOString(),
        periodFrom: new Date(Math.min(...inside.map((p) => new Date(p.createdAt).getTime()))).toISOString(),
        periodTo: new Date(at.getTime() - 60_000).toISOString(),
        transactionCount: inside.length,
        grossAmount: gross,
        mdrAmount: mdr,
        netAmount: gross - mdr,
      });
    });
  }
  return out.sort((a, b) => b.settledAt.localeCompare(a.settledAt));
}

/** Next settlement window label, e.g. "14:00" or "besok 08:00". */
export function nextWindow(now = new Date()) {
  const h = SETTLEMENT_WINDOWS.find((w) => w > now.getHours());
  return h ? `${String(h).padStart(2, "0")}:00` : "besok 08:00";
}
