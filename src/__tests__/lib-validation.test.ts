import {
  accountSchema, addressSchema, businessInfoSchema, formatBusinessLocation, isEmail, ktpSchema,
  ownerDetailsSchema, parseBusinessLocation, passwordRules, qrisDisplayNameSchema,
} from "@/lib/validation";

const msgs = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues.map((i) => i.message) ?? [];

describe("validation: password & email", () => {
  it("passwordRules menandai tiap aturan sesuai input", () => {
    expect(passwordRules("abc").map((r) => r.ok)).toEqual([false, false, true]);
    expect(passwordRules("12345678").map((r) => r.ok)).toEqual([true, true, false]);
    expect(passwordRules("abcd1234").every((r) => r.ok)).toBe(true);
  });

  it("passwordRules memiliki label yang tetap", () => {
    expect(passwordRules("").map((r) => r.label)).toEqual(["Minimal 8 karakter", "Angka", "Huruf"]);
  });

  it("isEmail menerima email valid dan mengabaikan spasi tepi", () => {
    expect(isEmail("a@b.co")).toBe(true);
    expect(isEmail("  budi@mail.com  ")).toBe(true);
  });

  it("isEmail menolak format tidak valid", () => {
    for (const v of ["", "abc", "a@b", "a b@c.com", "@b.com", "a@.com"]) expect(isEmail(v)).toBe(false);
  });
});

describe("validation: accountSchema", () => {
  it("lolos untuk rekening 10 digit dan HP minimal 9 karakter", () => {
    expect(accountSchema.safeParse({ rek: "1234567890", phone: "812345678" }).success).toBe(true);
  });

  it("menolak rekening bukan 10 digit", () => {
    for (const rek of ["123456789", "12345678901", "12345abcde", ""]) {
      const r = accountSchema.safeParse({ rek, phone: "812345678" });
      expect(r.success).toBe(false);
      expect(msgs(r)).toContain("Nomor rekening BNI harus 10 digit");
    }
  });

  it("menolak nomor HP terlalu pendek", () => {
    const r = accountSchema.safeParse({ rek: "1234567890", phone: "81234567" });
    expect(msgs(r)).toEqual(["Isi nomor HP yang terdaftar di rekening"]);
  });
});

describe("validation: KTP & pemilik", () => {
  it("ktpSchema menerima NIK 16 digit dan nama >= 3 huruf", () => {
    expect(ktpSchema.safeParse({ nik: "3174012345678901", name: "Budi" }).success).toBe(true);
  });

  it("ktpSchema menolak NIK salah dan nama pendek (setelah trim)", () => {
    expect(msgs(ktpSchema.safeParse({ nik: "123", name: "Budi" }))).toEqual(["NIK harus 16 digit"]);
    expect(msgs(ktpSchema.safeParse({ nik: "3174012345678901", name: "  Bu " }))).toEqual(["Isi nama sesuai KTP"]);
  });

  it("ownerDetailsSchema hanya memerlukan nik dan alamat", () => {
    expect(ownerDetailsSchema.safeParse({ nik: "3174012345678901", address: "Jl. Mawar" }).success).toBe(true);
    expect(msgs(ownerDetailsSchema.safeParse({ nik: "3174012345678901", address: "   " }))).toEqual(["Isi alamat pemilik sesuai KTP"]);
  });
});

describe("validation: nama tampilan QRIS", () => {
  it("menerima huruf, angka, spasi, titik, koma, tanda hubung", () => {
    expect(qrisDisplayNameSchema.safeParse("Warung Budi 2, Jl.-Baru").success).toBe(true);
  });

  it("menerima huruf beraksen (unicode)", () => {
    expect(qrisDisplayNameSchema.safeParse("Café Ñandú").success).toBe(true);
  });

  it("menolak kosong, terlalu panjang, dan simbol", () => {
    expect(msgs(qrisDisplayNameSchema.safeParse("   "))).toContain("Isi nama tampilan QRIS");
    expect(qrisDisplayNameSchema.safeParse("a".repeat(26)).success).toBe(false);
    expect(qrisDisplayNameSchema.safeParse("a".repeat(25)).success).toBe(true);
    expect(msgs(qrisDisplayNameSchema.safeParse("Toko@Budi"))).toContain("Gunakan huruf, angka, spasi, titik, koma, atau tanda hubung");
  });
});

describe("validation: lokasi usaha", () => {
  it("formatBusinessLocation memakai enam desimal", () => {
    expect(formatBusinessLocation({ lat: -6.2, lng: 106.816666 })).toBe("-6.200000, 106.816666");
  });

  it("parseBusinessLocation membaca balik hasil format", () => {
    const point = { lat: -6.175392, lng: 106.827153 };
    expect(parseBusinessLocation(formatBusinessLocation(point))).toEqual(point);
  });

  it("parseBusinessLocation toleran terhadap spasi dan bilangan bulat", () => {
    expect(parseBusinessLocation("  10 ,  20  ")).toEqual({ lat: 10, lng: 20 });
  });

  it("parseBusinessLocation menolak format salah dan koordinat di luar rentang", () => {
    expect(parseBusinessLocation("abc")).toBeUndefined();
    expect(parseBusinessLocation("1;2")).toBeUndefined();
    expect(parseBusinessLocation("91, 10")).toBeUndefined();
    expect(parseBusinessLocation("10, 181")).toBeUndefined();
    expect(parseBusinessLocation("-90, 180")).toEqual({ lat: -90, lng: 180 });
  });
});

describe("validation: businessInfoSchema", () => {
  const valid = { businessName: "Toko Budi", yearEstablished: "2020", businessType: "UMKM", categoryCode: "c1" };

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-06-15T00:00:00Z"));
  });
  afterEach(() => jest.useRealTimers());

  it("lolos untuk data valid dan referralCode opsional", () => {
    expect(businessInfoSchema.safeParse(valid).success).toBe(true);
    expect(businessInfoSchema.safeParse({ ...valid, referralCode: "ABC123" }).success).toBe(true);
  });

  it("tahun berdiri dibatasi 1950 sampai tahun berjalan", () => {
    const ok = (y: string) => businessInfoSchema.safeParse({ ...valid, yearEstablished: y }).success;
    expect(ok("1950")).toBe(true);
    expect(ok("2026")).toBe(true);
    expect(ok("2027")).toBe(false);
    expect(ok("1949")).toBe(false);
    expect(ok("20a0")).toBe(false);
    expect(ok("202")).toBe(false);
  });

  it("menolak nama kosong/ >25, jenis dan kategori kosong, referral >12", () => {
    expect(msgs(businessInfoSchema.safeParse({ ...valid, businessName: " " }))).toContain("Isi nama toko/usaha");
    expect(businessInfoSchema.safeParse({ ...valid, businessName: "x".repeat(26) }).success).toBe(false);
    expect(msgs(businessInfoSchema.safeParse({ ...valid, businessType: "" }))).toContain("Pilih jenis usaha");
    expect(msgs(businessInfoSchema.safeParse({ ...valid, categoryCode: "" }))).toContain("Pilih kategori toko/usaha");
    expect(businessInfoSchema.safeParse({ ...valid, referralCode: "x".repeat(13) }).success).toBe(false);
  });
});

describe("validation: addressSchema", () => {
  const valid = {
    useKtpAddress: false, street: "Jl. Mawar No. 1", province: "DKI", city: "Jakarta", district: "Menteng", village: "Gondangdia", postalCode: "10350",
  };

  it("lolos untuk alamat lengkap", () => {
    expect(addressSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak jalan < 10 karakter dan kode pos bukan 5 digit", () => {
    expect(msgs(addressSchema.safeParse({ ...valid, street: "Jl. A" }))).toEqual(["Isi alamat lengkap"]);
    expect(msgs(addressSchema.safeParse({ ...valid, postalCode: "1035" }))).toEqual(["Kode pos 5 digit"]);
  });

  it("menandai wilayah kosong sebagai wajib dipilih", () => {
    const r = addressSchema.safeParse({ ...valid, province: "", city: "", district: "", village: "" });
    expect(msgs(r)).toEqual(Array(4).fill("Wajib dipilih"));
  });
});
