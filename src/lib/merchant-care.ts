/**
 * Kontak resmi Merchant Care BNI, diperiksa 28 Des 2026 di
 * https://www.bni.co.id/en-us/help-support/contact-bni (bagian "Merchant Care & Agen46").
 * Jangan ganti dengan nomor dari sumber lain: nomor call center palsu yang mengatasnamakan BNI beredar.
 */
export const MERCHANT_CARE = { phone: "1500146", email: "merchantcare@bni.co.id" } as const;

export const merchantCareTel = `tel:${MERCHANT_CARE.phone}`;

export const merchantCareMailto = (subject: string, body = "") =>
  `mailto:${MERCHANT_CARE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
