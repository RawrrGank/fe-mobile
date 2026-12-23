import {
  dateFull, dateLong, dateTime, ddmmyyyyToIso, fileSize, formatPhone, fromLocalPhone, greeting,
  isoToDdmmyyyy, maskDate, percent, rupiah, timeHM, timeWib, toLocalPhone,
} from "@/lib/format";

describe("format (tambahan)", () => {
  it("rupiah membulatkan pecahan dan menangani negatif", () => {
    expect(rupiah(1499.6)).toBe("Rp1.500");
    expect(rupiah(-2500)).toBe("Rp-2.500");
  });

  it("timeHM memakai zona waktu lokal dengan nol di depan", () => {
    const d = new Date(2026, 0, 5, 7, 3);
    expect(timeHM(d.toISOString())).toBe("07:03");
  });

  it("dateLong memformat tanggal Indonesia pada zona waktu tertentu", () => {
    expect(dateLong("2026-12-06T20:00:00Z", "Asia/Jakarta")).toMatch(/07/);
    expect(dateLong("2026-12-06T12:00:00Z", "UTC")).toMatch(/06 Des 2026/);
  });

  it("timeWib memakai titik dua dan zona Asia/Jakarta", () => {
    expect(timeWib("2026-12-06T07:05:00Z")).toBe("14:05");
  });

  it("dateTime menggabungkan tanggal, jam, dan WIB", () => {
    expect(dateTime("2026-12-06T12:00:00Z")).toMatch(/2026 · \d{2}:\d{2} WIB$/);
  });

  it("dateFull memakai nama bulan lengkap", () => {
    expect(dateFull(new Date(2026, 11, 6))).toBe("06 Desember 2026");
  });

  it("greeting mengikuti batas jam", () => {
    const at = (h: number) => greeting(new Date(2026, 0, 1, h));
    expect([at(0), at(10), at(11), at(14), at(15), at(17), at(18), at(23)])
      .toEqual(["pagi", "pagi", "siang", "siang", "sore", "sore", "malam", "malam"]);
  });

  it("greeting default memakai waktu saat ini", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 1, 16));
    expect(greeting()).toBe("sore");
    jest.useRealTimers();
  });

  it("formatPhone menyisipkan spasi tiap empat digit", () => {
    expect(formatPhone("081234567890")).toBe("0812 3456 7890");
    expect(formatPhone("0812")).toBe("0812");
  });

  it("toLocalPhone/fromLocalPhone saling berkebalikan", () => {
    expect(toLocalPhone("0812345")).toBe("0812345");
    expect(fromLocalPhone("0812345")).toBe("812345");
    expect(fromLocalPhone(toLocalPhone("812345"))).toBe("812345");
  });

  it("ddmmyyyyToIso dan isoToDdmmyyyy mengonversi dua arah", () => {
    expect(ddmmyyyyToIso("15/07/1990")).toBe("1990-07-15");
    expect(ddmmyyyyToIso("1990-07-15")).toBe("");
    expect(isoToDdmmyyyy("1990-07-15")).toBe("15/07/1990");
    expect(isoToDdmmyyyy("1990-07-15T00:00:00Z")).toBe("15/07/1990");
    expect(isoToDdmmyyyy(null)).toBe("");
    expect(isoToDdmmyyyy(undefined)).toBe("");
    expect(isoToDdmmyyyy("xx")).toBe("");
  });

  it("maskDate menambah garis miring saat mengetik", () => {
    expect(maskDate("1")).toBe("1");
    expect(maskDate("15")).toBe("15");
    expect(maskDate("1507")).toBe("15/07");
    expect(maskDate("15071990")).toBe("15/07/1990");
    expect(maskDate("15/07/1990123")).toBe("15/07/1990");
    expect(maskDate("ab")).toBe("");
  });

  it("percent memberi panah naik/turun dan satu desimal", () => {
    expect(percent(12.34)).toBe("▲ 12,3%");
    expect(percent(-5)).toBe("▼ 5%");
    expect(percent(0)).toBe("▲ 0%");
  });

  it("fileSize memakai KB di bawah 1 MB dan MB di atasnya", () => {
    expect(fileSize(834221)).toBe("815 KB");
    expect(fileSize(10)).toBe("1 KB");
    expect(fileSize(1887436)).toBe("1,8 MB");
  });
});
