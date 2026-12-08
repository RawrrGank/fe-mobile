import { z } from "zod";

/**
 * Validation rules + messages copied from the prototype (valOnb, passRules).
 * The backend validates again (422 VALIDATION_FAILED); this is only for fast feedback.
 */

export const passwordRules = (p: string) =>
  [
    { ok: p.length >= 8 && p.length <= 12, label: "8 - 12 karakter" },
    { ok: /\d/.test(p), label: "Angka" },
    { ok: /[a-z]/.test(p) && /[A-Z]/.test(p), label: "Huruf besar dan kecil" },
    { ok: /[^A-Za-z0-9]/.test(p), label: "Karakter spesial (termasuk ! # $ % & * / = ? ^ _ { | } ~ .)" },
  ] as const;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Step 1 — rekening + No. HP (digits after +62) */
export const accountSchema = z.object({
  rek: z.string().regex(/^\d{10}$/, "Nomor rekening BNI harus 10 digit"),
  phone: z.string().min(9, "Isi nomor HP yang terdaftar di rekening"),
});
export type AccountForm = z.infer<typeof accountSchema>;

/** Phone-mismatch path — KTP data read by OCR, editable */
export const ktpSchema = z.object({
  nik: z.string().regex(/^\d{16}$/, "NIK harus 16 digit"),
  name: z.string().trim().min(3, "Isi nama sesuai KTP"),
});
export type KtpForm = z.infer<typeof ktpSchema>;

/** Step 7 — informasi usaha */
export const businessInfoSchema = z.object({
  businessName: z.string().trim().min(1, "Isi nama toko/usaha").max(25),
  yearEstablished: z.string().refine((v) => {
    const y = Number(v);
    return /^\d{4}$/.test(v) && y >= 1950 && y <= new Date().getFullYear();
  }, "Isi tahun 4 digit, maksimal tahun ini"),
  businessType: z.string().min(1, "Pilih jenis usaha"),
  categoryCode: z.string().min(1, "Pilih kategori toko/usaha"),
  referralCode: z.string().max(12).optional(),
});
export type BusinessInfoForm = z.infer<typeof businessInfoSchema>;

/** Step 8 — alamat usaha */
export const addressSchema = z.object({
  useKtpAddress: z.boolean(),
  street: z.string().trim().min(10, "Isi alamat lengkap"),
  province: z.string().min(1, "Wajib dipilih"),
  city: z.string().min(1, "Wajib dipilih"),
  district: z.string().min(1, "Wajib dipilih"),
  village: z.string().min(1, "Wajib dipilih"),
  postalCode: z.string().regex(/^\d{5}$/, "Kode pos 5 digit"),
});
export type AddressForm = z.infer<typeof addressSchema>;
