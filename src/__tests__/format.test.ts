import { firstName, onlyDigits, rupiah, toLocalPhone, wibDay } from "@/lib/format";

describe("format", () => {
  it("memformat rupiah dengan pemisah ribuan Indonesia", () => {
    expect(rupiah(1500000)).toBe("Rp1.500.000");
    expect(rupiah(0)).toBe("Rp0");
  });

  it("mengambil nama depan dan aman untuk nilai kosong", () => {
    expect(firstName("Budi Santoso")).toBe("Budi");
    expect(firstName(null)).toBe("");
  });

  it("membersihkan dan mengonversi nomor telepon", () => {
    expect(onlyDigits("0812-3456 789")).toBe("08123456789");
    expect(toLocalPhone("812345")).toBe("0812345");
  });

  it("menentukan hari WIB, bukan hari UTC", () => {
    // 20:00 UTC tanggal 1 sudah 03:00 WIB tanggal 2.
    expect(wibDay(new Date("2026-01-01T20:00:00Z"))).toBe("2026-01-02");
  });
});
