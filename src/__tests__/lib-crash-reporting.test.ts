import { redact, scrubBreadcrumb, scrubEvent } from "@/lib/crash-reporting";

jest.mock("@sentry/react-native", () => ({ init: jest.fn(), setTags: jest.fn() }));
jest.mock("expo-updates", () => ({}));

it("menyamarkan data pribadi di pesan galat", () => {
  expect(redact("Gagal https://x.id/ktp?sig=1 untuk rina@x.id rek 1234567890 hp +62 812-3456-7890"))
    .toBe("Gagal [url] untuk [email] rek [angka] hp [angka]");
  expect(redact("HTTP 500 di baris 12")).toBe("HTTP 500 di baris 12");
});

it("membuang pengguna, request, dan extra dari laporan", () => {
  const event = scrubEvent({ type: undefined, user: { email: "a@b.id" }, request: { url: "x" }, extra: { a: 1 }, exception: { values: [{ value: "NIK 3171234567890001" }] } });
  expect(event).toEqual({ type: undefined, exception: { values: [{ value: "NIK [angka]" }] } });
});

it("jejak HTTP tidak memuat URL; konsol dan sentuhan dibuang", () => {
  expect(scrubBreadcrumb({ category: "fetch", data: { url: "https://x/ktp?sig=1", method: "GET", status_code: 500 } })?.data).toEqual({ method: "GET", status_code: 500 });
  expect(scrubBreadcrumb({ category: "console", message: "token" })).toBeNull();
  expect(scrubBreadcrumb({ category: "touch", message: "Rina" })).toBeNull();
});
