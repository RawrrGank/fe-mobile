/** Money is an integer number of rupiah. 15000 → "Rp15.000" */
export const rupiah = (n: number) => {
  const r = Math.round(n);
  return (r < 0 ? "-Rp" : "Rp") + Math.abs(r).toLocaleString("id-ID");
};

export const dateLong = (iso: string | number | Date, timeZone?: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone });

/** "24 Des" (WIB) */
export const dateShort = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

/** Jam di aplikasi selalu WIB, bukan zona waktu perangkat. */
export const timeWib = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":");

export const wibDay = (date: Date) =>
  new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Jam pencairan berikutnya: "14.00 WIB", "besok, 08.00 WIB", atau dengan tanggal bila lebih jauh. */
export const nextRunLabel = (iso: string, now: Date) => {
  const time = `${timeWib(iso).replace(":", ".")} WIB`;
  const day = wibDay(new Date(iso));
  if (day === wibDay(now)) return time;
  return `${day === wibDay(new Date(now.getTime() + 86_400_000)) ? "besok" : dateLong(iso, "Asia/Jakarta")}, ${time}`;
};

export const dateTime = (iso: string) => `${dateLong(iso, "Asia/Jakarta")} · ${timeWib(iso)} WIB`;

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 11) return "pagi";
  if (h < 15) return "siang";
  if (h < 18) return "sore";
  return "malam";
};

export const firstName = (full?: string | null) => (full ?? "").trim().split(/\s+/)[0] ?? "";

/** "081234567890" → "0812 3456 7890" */
export const formatPhone = (p: string) => p.replace(/(\d{4})(\d{4})(\d+)/, "$1 $2 $3");

/** UI keeps "+62" as a prefix; the API uses "08…" */
export const toLocalPhone = (digitsAfter62: string) => "0" + digitsAfter62.replace(/^0+/, "");
export const fromLocalPhone = (local: string) => local.replace(/^0/, "");

/** "15/07/1990" ↔ "1990-07-15" (birth date is typed, no native date picker needed) */
export const ddmmyyyyToIso = (v: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
};
export const isoToDdmmyyyy = (v?: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

/** Adds slashes while typing: "1507" → "15/07" */
export const maskDate = (raw: string) => {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

export const onlyDigits = (v: string) => v.replace(/\D/g, "");

export const percent = (n: number) => `${n >= 0 ? "▲" : "▼"} ${Math.abs(n).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;

/** 834221 → "815 KB", 1887436 → "1,8 MB" */
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;

/** "06 Desember 2026" (prototype dLong) */
export const dateFull = (iso: string | number | Date) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
