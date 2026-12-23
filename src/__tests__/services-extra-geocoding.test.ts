import { reverseGeocode, searchPlaces } from "@/services/geocoding";

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

const feature = (properties: Record<string, unknown>, coordinates: unknown = [106.8, -6.2]) => ({
  geometry: { type: "Point", coordinates }, properties: { countrycode: "ID", ...properties },
});
const respond = (features: unknown[], ok = true) => fetchMock.mockResolvedValue({ ok, json: async () => ({ features }) });

describe("geocoding.searchPlaces", () => {
  it("memanggil Photon dengan q (dipangkas), countrycode ID, limit 5 dan header bahasa", async () => {
    respond([]);
    await expect(searchPlaces("  Kemang  ")).resolves.toEqual([]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/^https:\/\/photon\.komoot\.io\/api\?/);
    const params = new URL(url).searchParams;
    expect(Object.fromEntries(params)).toEqual({ q: "Kemang", countrycode: "ID", limit: "5" });
    expect(init.headers).toEqual({ Accept: "application/json", "Accept-Language": "id" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("memetakan fitur: titik (lng,lat dibalik), alamat tanpa duplikat, kode pos valid", async () => {
    respond([feature({
      name: "Jalan Kemang", street: "Jalan Kemang", housenumber: "5", locality: "Bangka", district: "Mampang",
      city: "Jakarta", county: "Kota Jakarta Selatan", state: "DKI Jakarta", postcode: "12730",
    })]);
    const [place] = await searchPlaces("kemang");
    expect(place).toEqual({
      point: { lat: -6.2, lng: 106.8 },
      title: "Jalan Kemang",
      address: "Jalan Kemang 5, Bangka, Mampang, Jakarta, Kota Jakarta Selatan, DKI Jakarta, 12730",
      cityNames: ["Kota Jakarta Selatan", "Jakarta", "Kota Jakarta Selatan"], // urutan: kota, county berkualifikasi, city, county (tidak dideduplikasi)
      province: "DKI Jakarta",
      district: "Mampang",
      village: "Bangka",
      postalCode: "12730",
    });
  });

  it("kota (osm place=city) mendapat awalan Kota kecuali sudah Kota/Kabupaten", async () => {
    respond([
      feature({ name: "Bandung", type: "city", osm_key: "place", osm_value: "city" }),
      feature({ name: "Kabupaten Bogor", type: "city", osm_key: "place", osm_value: "city" }),
      feature({ name: "Sleman", type: "county" }),
    ]);
    const places = await searchPlaces("x");
    expect(places.map((place) => place.title)).toEqual(["Kota Bandung", "Kabupaten Bogor", "Sleman"]);
    expect(places[0].cityNames).toEqual(["Kota Bandung"]);
  });

  it("district/locality/village diturunkan dari type dan osm_value bila field eksplisit tidak ada", async () => {
    respond([
      feature({ name: "Tebet", type: "district" }),
      feature({ name: "Cipete", type: "district", osm_value: "village" }),
      feature({ name: "Gandaria", type: "locality" }),
    ]);
    const [a, b, c] = await searchPlaces("x");
    expect(a).toMatchObject({ district: "Tebet", village: undefined });
    expect(b).toMatchObject({ district: undefined, village: "Cipete" });
    expect(c).toMatchObject({ village: "Gandaria" });
  });

  it("kabupaten dari county dipakai sebagai nama kota; kode pos tidak 5 digit dibuang", async () => {
    respond([feature({ name: "Toko", county: "Kab. Bekasi", city: "Cikarang", postcode: "1234" })]);
    const [place] = await searchPlaces("x");
    expect(place.cityNames).toEqual(["Kab. Bekasi", "Cikarang", "Kab. Bekasi"]);
    expect(place.postalCode).toBeUndefined();
  });

  it("judul jatuh ke jalan+nomor, lalu city, lalu county; tanpa semuanya fitur dibuang", async () => {
    respond([
      feature({ street: "Jl. Mawar", housenumber: "3" }),
      feature({ city: "Depok" }),
      feature({ county: "Sleman Regency" }),
      feature({ state: "Bali" }),
    ]);
    expect((await searchPlaces("x")).map((place) => place.title)).toEqual(["Jl. Mawar 3", "Depok", "Sleman Regency"]);
  });

  it("alamat tidak menggandakan jalan bila nama = jalan", async () => {
    respond([feature({ name: "Jl. Mawar", street: "Jl. Mawar", housenumber: "3" })]);
    expect((await searchPlaces("x"))[0].address).toBe("Jl. Mawar 3");
  });

  it("membuang negara non-ID (huruf besar/kecil), tanpa countrycode, koordinat di luar rentang, dan fitur rusak", async () => {
    respond([
      feature({ name: "Singapore", countrycode: "SG" }),
      feature({ name: "Tanpa negara", countrycode: undefined }),
      feature({ name: "Kecil", countrycode: "id" }),
      feature({ name: "Di luar" }, [200, 0]),
      feature({ name: "Di luar 2" }, [0, 95]),
      { geometry: { type: "LineString", coordinates: [] }, properties: {} },
      "rusak",
    ]);
    expect((await searchPlaces("x")).map((place) => place.title)).toEqual(["Kecil"]);
  });

  it("response tidak ok -> error ramah; payload tanpa features -> error validasi", async () => {
    respond([], false);
    await expect(searchPlaces("x")).rejects.toThrow("Pencarian lokasi sedang tidak tersedia.");
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
    await expect(searchPlaces("x")).rejects.toThrow();
  });

  it("network error merambat; timeout 8 detik membatalkan request", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    await expect(searchPlaces("x")).rejects.toThrow("Network request failed");

    jest.useFakeTimers();
    try {
      fetchMock.mockImplementation((_url: string, init: { signal: AbortSignal }) => new Promise((_, reject) => {
        init.signal.addEventListener("abort", () => reject(new Error("aborted")));
      }));
      const pending = searchPlaces("x");
      const assertion = expect(pending).rejects.toThrow("aborted");
      await jest.advanceTimersByTimeAsync(8_000);
      await assertion;
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("geocoding.reverseGeocode", () => {
  it("memanggil /reverse dengan lat, lon, limit 1, radius 1 dan mengembalikan hasil pertama", async () => {
    respond([feature({ name: "Alun-alun" })]);
    const place = await reverseGeocode({ lat: -7.25, lng: 112.75 });
    const params = new URL(fetchMock.mock.calls[0][0]).searchParams;
    expect(fetchMock.mock.calls[0][0]).toContain("/reverse?");
    expect(Object.fromEntries(params)).toEqual({ lat: "-7.25", lon: "112.75", limit: "1", radius: "1" });
    expect(place).toMatchObject({ title: "Alun-alun" });
  });

  it("tanpa hasil -> undefined", async () => {
    respond([]);
    await expect(reverseGeocode({ lat: 0, lng: 0 })).resolves.toBeUndefined();
  });
});

describe("geocoding: EXPO_PUBLIC_GEOCODING_URL", () => {
  it("dipakai sebagai base URL dengan slash akhir dibuang", async () => {
    process.env.EXPO_PUBLIC_GEOCODING_URL = " https://geo.test/// ";
    let mod!: typeof import("@/services/geocoding");
    jest.isolateModules(() => { mod = require("@/services/geocoding"); });
    delete process.env.EXPO_PUBLIC_GEOCODING_URL;
    respond([]);
    await mod.searchPlaces("x");
    expect(fetchMock.mock.calls[0][0]).toMatch(/^https:\/\/geo\.test\/api\?/);
  });
});
