import { matchCity } from "@/lib/match-city";

const city = (name: string) => ({ name });

describe("match-city", () => {
  it("mencocokkan nama persis tanpa mempedulikan huruf besar", () => {
    const list = [city("Kota Bandung"), city("Kabupaten Bandung")];
    expect(matchCity(list, ["kota bandung"])).toBe(list[0]);
  });

  it("menormalkan singkatan Kab., Kotamadya, dan Kota Administrasi", () => {
    const list = [city("Kabupaten Bogor"), city("Kota Jakarta Selatan")];
    expect(matchCity(list, ["Kab. Bogor"])).toBe(list[0]);
    expect(matchCity(list, ["Kotamadya Jakarta Selatan"])).toBe(list[1]);
    expect(matchCity(list, ["Kota Administrasi Jakarta Selatan"])).toBe(list[1]);
  });

  it("tanpa kualifier dan hanya satu kandidat: cocok", () => {
    const list = [city("Kota Surabaya")];
    expect(matchCity(list, ["Surabaya"])).toBe(list[0]);
  });

  it("tanpa kualifier dan ambigu: tidak mengembalikan apa pun", () => {
    const list = [city("Kota Bandung"), city("Kabupaten Bandung")];
    expect(matchCity(list, ["Bandung"])).toBeUndefined();
  });

  it("kualifier tidak cocok dengan satu-satunya kandidat: tidak cocok", () => {
    const list = [city("Kabupaten Malang")];
    expect(matchCity(list, ["Kota Malang"])).toBeUndefined();
  });

  it("kandidat tanpa kualifier cocok dengan kualifier apa pun", () => {
    const list = [city("Yogyakarta")];
    expect(matchCity(list, ["Kota Yogyakarta"])).toBe(list[0]);
  });

  it("mencoba nama berikutnya bila nama pertama gagal", () => {
    const list = [city("Kota Medan")];
    expect(matchCity(list, ["Tidak Ada", "Medan"])).toBe(list[0]);
  });

  it("mengembalikan undefined untuk daftar atau nama kosong", () => {
    expect(matchCity([], ["Medan"])).toBeUndefined();
    expect(matchCity([city("Kota Medan")], [])).toBeUndefined();
  });

  it("mengabaikan titik dan spasi berlebih", () => {
    const list = [city("Kota  Tangerang   Selatan")];
    expect(matchCity(list, ["Kota Tangerang Selatan"])).toBe(list[0]);
  });
});
