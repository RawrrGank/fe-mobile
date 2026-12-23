import {
  dayLong, dayMonth, daysIn, isMonth, monthName, monthShort, oldestDate, periodLabel, periodRange, periodRanges,
  recentMonths, shiftDate, shortRange,
} from "../period";

// 2026-12-23 12.00 WIB
const NOW = new Date("2026-12-23T05:00:00Z");

describe("reports/period", () => {
  it("shiftDate menggeser hari melewati batas bulan dan tahun", () => {
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("daysIn menghitung inklusif", () => {
    expect(daysIn({ dateFrom: "2026-12-01", dateTo: "2026-12-01" })).toBe(1);
    expect(daysIn({ dateFrom: "2026-12-01", dateTo: "2026-12-07" })).toBe(7);
  });

  it("isMonth hanya cocok YYYY-MM", () => {
    expect(isMonth("2026-12")).toBe(true);
    expect(isMonth("today")).toBe(false);
    expect(isMonth({ dateFrom: "2026-12-01", dateTo: "2026-12-02" })).toBe(false);
  });

  it("monthName dan monthShort", () => {
    expect(monthName("2026-12")).toBe("Desember 2026");
    expect(monthShort("2026-05")).toBe("Mei 2026");
  });

  it("recentMonths: bulan ini dan 5 sebelumnya", () => {
    expect(recentMonths(NOW)).toEqual(["2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07"]);
  });

  it("recentMonths memakai hari WIB (tengah malam WIB sudah bulan baru)", () => {
    expect(recentMonths(new Date("2026-11-30T17:30:00Z"))[0]).toBe("2026-12");
  });

  it("oldestDate mundur 6 bulan dan dijepit ke akhir bulan", () => {
    expect(oldestDate(NOW)).toBe("2026-06-23");
    expect(oldestDate(new Date("2026-08-31T05:00:00Z"))).toBe("2026-02-28");
  });

  describe("periodRange", () => {
    it.each([
      ["today", "2026-12-23", "2026-12-23"],
      ["yesterday", "2026-12-22", "2026-12-22"],
      ["7d", "2026-12-17", "2026-12-23"],
      ["30d", "2026-11-24", "2026-12-23"],
    ] as const)("%s", (period, dateFrom, dateTo) => {
      expect(periodRange(period, NOW)).toEqual({ dateFrom, dateTo });
    });

    it("bulan berjalan berhenti di hari ini", () => {
      expect(periodRange("2026-12", NOW)).toEqual({ dateFrom: "2026-12-01", dateTo: "2026-12-23" });
    });

    it("bulan lampau penuh sampai akhir bulan", () => {
      expect(periodRange("2026-11", NOW)).toEqual({ dateFrom: "2026-11-01", dateTo: "2026-11-30" });
      expect(periodRange("2026-02", NOW)).toEqual({ dateFrom: "2026-02-01", dateTo: "2026-02-28" });
    });

    it("rentang kustom dikembalikan apa adanya", () => {
      const range = { dateFrom: "2026-10-01", dateTo: "2026-10-05" };
      expect(periodRange(range, NOW)).toBe(range);
    });
  });

  describe("periodRanges", () => {
    it("hari ini dibandingkan dengan kemarin", () => {
      const r = periodRanges("today", NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-12-22", dateTo: "2026-12-22" });
      expect(r.previousLabel).toBe("kemarin");
    });

    it("kemarin dibandingkan dengan hari sebelumnya", () => {
      const r = periodRanges("yesterday", NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-12-21", dateTo: "2026-12-21" });
      expect(r.previousLabel).toBe("hari sebelumnya");
    });

    it("7 hari dibandingkan dengan 7 hari sebelumnya", () => {
      const r = periodRanges("7d", NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-12-10", dateTo: "2026-12-16" });
      expect(r.previousLabel).toBe("7 hari sebelumnya");
    });

    it("bulan berjalan dibandingkan dengan rentang hari yang sama bulan lalu", () => {
      const r = periodRanges("2026-12", NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-11-01", dateTo: "2026-11-23" });
      expect(r.previousLabel).toBe("1–23 November");
    });

    it("hari bulan berjalan dijepit ke panjang bulan lalu", () => {
      const r = periodRanges("2026-03", new Date("2026-03-30T05:00:00Z"));
      expect(r.previous).toEqual({ dateFrom: "2026-02-01", dateTo: "2026-02-28" });
      expect(r.previousLabel).toBe("1–28 Februari");
    });

    it("bulan lampau dibandingkan dengan bulan penuh sebelumnya", () => {
      const r = periodRanges("2026-11", NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-10-01", dateTo: "2026-10-31" });
      expect(r.previousLabel).toBe("Oktober");
    });

    it("pembanding di luar jendela 6 bulan menjadi null", () => {
      expect(periodRanges("2026-06", NOW).previous).toBeNull();
      expect(periodRanges({ dateFrom: "2026-06-23", dateTo: "2026-06-30" }, NOW).previous).toBeNull();
    });

    it("rentang kustom memakai panjang yang sama", () => {
      const r = periodRanges({ dateFrom: "2026-12-10", dateTo: "2026-12-12" }, NOW);
      expect(r.previous).toEqual({ dateFrom: "2026-12-07", dateTo: "2026-12-09" });
      expect(r.previousLabel).toBe("3 hari sebelumnya");
    });
  });

  describe("label", () => {
    it("shortRange satu hari, satu bulan, lintas bulan", () => {
      expect(shortRange({ dateFrom: "2026-12-22", dateTo: "2026-12-22" })).toBe("22 Des");
      expect(shortRange({ dateFrom: "2026-12-16", dateTo: "2026-12-22" })).toBe("16–22 Des");
      expect(shortRange({ dateFrom: "2026-11-28", dateTo: "2026-12-04" })).toBe("28 Nov – 4 Des");
    });

    it("periodLabel untuk preset, bulan, dan rentang", () => {
      expect(periodLabel("today")).toBe("Hari ini");
      expect(periodLabel("30d")).toBe("30 hari terakhir");
      expect(periodLabel("2026-12")).toBe("Desember 2026");
      expect(periodLabel({ dateFrom: "2026-12-16", dateTo: "2026-12-22" })).toBe("16–22 Des");
    });

    it("dayMonth dan dayLong", () => {
      expect(dayMonth("2026-12-22")).toBe("22 Des");
      expect(dayLong("2026-12-22")).toMatch(/22 Des$/);
    });
  });
});
