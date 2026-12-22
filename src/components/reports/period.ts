import { wibDay } from "@/lib/format";
import type { DateRange } from "@/services/analytics";

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type Preset = "today" | "yesterday" | "7d" | "30d";
export type Month = `${number}-${number}`;
/** A preset relative to today (WIB), a month as YYYY-MM, or a custom WIB range. */
export type Period = Preset | Month | DateRange;

export const PRESETS: { value: Preset; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "yesterday", label: "Kemarin" },
  { value: "7d", label: "7 hari terakhir" },
  { value: "30d", label: "30 hari terakhir" },
];

const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
export const shiftDate = (date: string, days: number) => iso(new Date(parse(date).getTime() + days * DAY));
const lastOfMonth = (year: number, month: number) => iso(new Date(Date.UTC(year, month, 0)));
const split = (month: string) => month.split("-").map(Number) as [number, number];
export const isMonth = (period: Period): period is Month => typeof period === "string" && /^\d{4}-\d{2}$/.test(period);
export const daysIn = ({ dateFrom, dateTo }: DateRange) => Math.round((parse(dateTo).getTime() - parse(dateFrom).getTime()) / DAY) + 1;

export const monthName = (month: string) => {
  const [year, mon] = split(month);
  return `${MONTHS[mon - 1]} ${year}`;
};
export const monthShort = (month: string) => {
  const [year, mon] = split(month);
  return `${SHORT[mon - 1]} ${year}`;
};

/** Current WIB month and the 5 before it; filters reach back at most 6 months (BC-39). */
export function recentMonths(now = new Date()) {
  const [year, mon] = split(wibDay(now).slice(0, 7));
  return Array.from({ length: 6 }, (_, index) => iso(new Date(Date.UTC(year, mon - 1 - index, 1))).slice(0, 7) as Month);
}

/** Oldest date the API accepts as dateFrom (BC-39). */
export function oldestDate(now = new Date()) {
  const today = parse(wibDay(now));
  const day = today.getUTCDate();
  today.setUTCDate(1);
  today.setUTCMonth(today.getUTCMonth() - 6);
  const last = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate();
  today.setUTCDate(Math.min(day, last));
  return iso(today);
}

export type PeriodRanges = {
  range: DateRange;
  /** The period it is compared with, or null when it falls outside the 6-month filter window. */
  previous: DateRange | null;
  previousLabel: string;
};

/** The range a period covers (WIB, inclusive). The current month stops at today. */
export function periodRange(period: Period, now = new Date()): DateRange {
  const today = wibDay(now);
  if (typeof period === "object") return period;
  switch (period) {
    case "today": return { dateFrom: today, dateTo: today };
    case "yesterday": return { dateFrom: shiftDate(today, -1), dateTo: shiftDate(today, -1) };
    case "7d": return { dateFrom: shiftDate(today, -6), dateTo: today };
    case "30d": return { dateFrom: shiftDate(today, -29), dateTo: today };
  }
  const [year, mon] = split(period);
  const end = lastOfMonth(year, mon);
  return { dateFrom: `${period}-01`, dateTo: end >= today ? today : end };
}

/** The range plus what it is compared with: the same number of days just before it; a month uses last month. */
export function periodRanges(period: Period, now = new Date()): PeriodRanges {
  const range = periodRange(period, now);
  const oldest = oldestDate(now);
  const allowed = (value: DateRange) => (value.dateFrom >= oldest ? value : null);
  if (isMonth(period)) {
    const [year, mon] = split(period);
    const current = lastOfMonth(year, mon) > range.dateTo;
    const prevMonth = iso(new Date(Date.UTC(year, mon - 2, 1))).slice(0, 7);
    const [prevYear, prevMon] = split(prevMonth);
    const prevEnd = lastOfMonth(prevYear, prevMon);
    const day = Number(range.dateTo.slice(8));
    const prevTo = current ? `${prevMonth}-${String(Math.min(day, Number(prevEnd.slice(8)))).padStart(2, "0")}` : prevEnd;
    return {
      range,
      previous: allowed({ dateFrom: `${prevMonth}-01`, dateTo: prevTo }),
      previousLabel: current ? `1–${Number(prevTo.slice(8))} ${MONTHS[prevMon - 1]}` : MONTHS[prevMon - 1],
    };
  }
  const length = daysIn(range);
  const prevTo = shiftDate(range.dateFrom, -1);
  const label = period === "today" ? "kemarin" : length === 1 ? "hari sebelumnya" : `${length} hari sebelumnya`;
  return { range, previous: allowed({ dateFrom: shiftDate(prevTo, -(length - 1)), dateTo: prevTo }), previousLabel: label };
}

/** "16–22 Des", "28 Nov – 4 Des", or "22 Des" for one day. */
export function shortRange({ dateFrom, dateTo }: DateRange) {
  const from = parse(dateFrom);
  const to = parse(dateTo);
  const tail = `${to.getUTCDate()} ${SHORT[to.getUTCMonth()]}`;
  if (dateFrom === dateTo) return tail;
  return from.getUTCMonth() === to.getUTCMonth() ? `${from.getUTCDate()}–${tail}` : `${from.getUTCDate()} ${SHORT[from.getUTCMonth()]} – ${tail}`;
}

/** Chip text for a period. */
export function periodLabel(period: Period) {
  if (typeof period === "object") return shortRange(period);
  if (isMonth(period)) return monthName(period);
  return PRESETS.find((preset) => preset.value === period)?.label ?? "Periode";
}

/** "22 Des" */
export const dayMonth = (date: string) => `${parse(date).getUTCDate()} ${SHORT[parse(date).getUTCMonth()]}`;

/** "Selasa, 22 Des" */
export function dayLong(date: string) {
  const value = parse(date);
  const weekday = value.toLocaleDateString("id-ID", { weekday: "long", timeZone: "UTC" });
  return `${weekday}, ${value.getUTCDate()} ${SHORT[value.getUTCMonth()]}`;
}

export const dayShort = (date: string) => parse(date).toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" });
