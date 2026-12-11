import { wibDay } from "./format";

const DAY = 24 * 60 * 60 * 1000;

export type RangeKey = "today" | "yesterday" | "7d" | "30d";
export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "yesterday", label: "Kemarin" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
];

/** WIB date range (YYYY-MM-DD, inclusive) for a preset. */
export function wibRange(key: RangeKey, now = new Date()) {
  const day = (offset: number) => wibDay(new Date(now.getTime() - offset * DAY));
  switch (key) {
    case "today":
      return { dateFrom: day(0), dateTo: day(0) };
    case "yesterday":
      return { dateFrom: day(1), dateTo: day(1) };
    case "7d":
      return { dateFrom: day(6), dateTo: day(0) };
    case "30d":
      return { dateFrom: day(29), dateTo: day(0) };
  }
}

export const rangeLabel = ({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }) => {
  const fmt = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  return dateFrom === dateTo ? fmt(dateFrom) : `${fmt(dateFrom)} – ${fmt(dateTo)}`;
};
