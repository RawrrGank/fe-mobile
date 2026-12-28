/**
 * Naskah resmi Syarat & Ketentuan (BC-11). Diisi setelah PM/legal menerbitkannya; tanpa URL, tautan tidak ditampilkan.
 * Alamat selain https diabaikan supaya pengguna tidak diarahkan ke halaman yang tidak aman.
 */
export function legalConfig() {
  const url = process.env.EXPO_PUBLIC_TERMS_URL?.trim();
  return {
    termsUrl: url && /^https:\/\/\S+$/i.test(url) ? url : undefined,
    /** Dikirim bersama persetujuan. Kosong berarti backend mencatat versi bawaannya. Batas backend 20 karakter. */
    termsVersion: process.env.EXPO_PUBLIC_TERMS_VERSION?.trim().slice(0, 20) || undefined,
  };
}
