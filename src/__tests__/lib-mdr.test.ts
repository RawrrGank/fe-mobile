import { legalConfig } from "@/lib/legal";
import { currentTariff, mdrScaleOf, tariffLines, type MdrTariff } from "@/lib/mdr";

const tariff = (effectiveFrom: string, aboveRate: number, scale: MdrTariff["scale"] = "MIKRO"): MdrTariff =>
  ({ scale, thresholdAmount: 500_000, belowRate: 0, aboveRate, effectiveFrom });

describe("tarif MDR", () => {
  const list = [tariff("2027-01-01", 0.5), tariff("2026-10-01", 0.3), tariff("2025-01-01", 0.7), tariff("2026-11-01", 0.9, "KECIL")];

  it("memakai tarif terbaru yang sudah berlaku, bukan yang akan datang", () => {
    expect(currentTariff(list, "MIKRO", new Date("2026-12-28T00:00:00Z"))?.aboveRate).toBe(0.3);
  });
  it("berganti tepat tengah malam WIB", () => {
    expect(currentTariff(list, "MIKRO", new Date("2026-12-31T16:59:59Z"))?.aboveRate).toBe(0.3);
    expect(currentTariff(list, "MIKRO", new Date("2026-12-31T17:00:00Z"))?.aboveRate).toBe(0.5);
  });
  it("tidak mengarang tarif untuk skala yang tidak ada", () => {
    expect(currentTariff(list, "MENENGAH")).toBeUndefined();
  });
  it("menulis persen dengan koma", () => {
    expect(tariffLines(list[1])).toEqual([{ label: "Sampai Rp500.000", value: "0%" }, { label: "Di atas Rp500.000", value: "0,3%" }]);
  });
  it("menurunkan skala dari omzet; usaha besar tidak punya tarif sendiri", () => {
    expect(mdrScaleOf({ turnover: "50JT_TO_167JT" })).toBe("MIKRO");
    expect(mdrScaleOf({ turnover: "167JT_TO_1250JT", businessScale: "UMI" })).toBe("KECIL");
    expect(mdrScaleOf({ businessScale: "UME" })).toBe("MENENGAH");
    expect(mdrScaleOf({ businessScale: "UBE" })).toBeUndefined();
  });
});

describe("naskah S&K", () => {
  // Expo memegang objek `process.env` asli, jadi nilainya diubah di tempat, bukan diganti objek baru.
  afterEach(() => { delete process.env.EXPO_PUBLIC_TERMS_URL; });
  it.each([["", undefined], ["http://bni.test/sk", undefined], ["javascript:alert(1)", undefined], ["https://bni.test/sk", "https://bni.test/sk"]])("%s → %s", (url, expected) => {
    process.env.EXPO_PUBLIC_TERMS_URL = url;
    expect(legalConfig().termsUrl).toBe(expected);
  });
});
