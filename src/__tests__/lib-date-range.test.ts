import { RANGE_OPTIONS, rangeLabel, wibRange } from "@/lib/date-range";

describe("date-range", () => {
  // 2026-12-23 18:00 UTC = 2026-12-24 01:00 WIB
  const now = new Date("2026-12-23T18:00:00Z");

  it("RANGE_OPTIONS berisi empat preset berurutan", () => {
    expect(RANGE_OPTIONS.map((o) => o.value)).toEqual(["today", "yesterday", "7d", "30d"]);
  });

  it("today dan yesterday memakai hari WIB, bukan UTC", () => {
    expect(wibRange("today", now)).toEqual({ dateFrom: "2026-12-24", dateTo: "2026-12-24" });
    expect(wibRange("yesterday", now)).toEqual({ dateFrom: "2026-12-23", dateTo: "2026-12-23" });
  });

  it("7d mencakup 7 hari inklusif dan 30d mencakup 30 hari", () => {
    expect(wibRange("7d", now)).toEqual({ dateFrom: "2026-12-18", dateTo: "2026-12-24" });
    expect(wibRange("30d", now)).toEqual({ dateFrom: "2026-11-25", dateTo: "2026-12-24" });
  });

  it("melintasi pergantian tahun", () => {
    expect(wibRange("7d", new Date("2027-01-02T03:00:00Z"))).toEqual({ dateFrom: "2026-12-27", dateTo: "2027-01-02" });
  });

  it("default parameter memakai waktu sistem", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-03-10T00:00:00Z"));
    expect(wibRange("today")).toEqual({ dateFrom: "2026-03-10", dateTo: "2026-03-10" });
    jest.useRealTimers();
  });

  it("rangeLabel menampilkan satu tanggal bila sama", () => {
    expect(rangeLabel({ dateFrom: "2026-12-06", dateTo: "2026-12-06" })).toBe("06 Des 2026");
  });

  it("rangeLabel menampilkan rentang dengan tanda pisah", () => {
    expect(rangeLabel({ dateFrom: "2026-12-01", dateTo: "2026-12-06" })).toBe("01 Des 2026 – 06 Des 2026");
  });
});
