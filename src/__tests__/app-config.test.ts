/** Penjaga mode demo di app.config.js. */
const KEYS = ["EXPO_PUBLIC_USE_MOCK", "APP_ENV", "EAS_BUILD_PROFILE", "NODE_ENV"];
// Babel menyimpan referensi `process.env`, jadi isinya diubah di tempat.
const env = process.env as Record<string, string | undefined>;
const original = Object.fromEntries(KEYS.map((key) => [key, env[key]]));
const reset = (values: Record<string, string | undefined>) => {
  for (const key of KEYS) {
    if (values[key] === undefined) delete env[key];
    else env[key] = values[key];
  }
};
const load = (values: Record<string, string>) => {
  reset({ NODE_ENV: "test", ...values });
  return require("../../app.config.js")({ config: { plugins: [], extra: {} } });
};

beforeEach(() => { jest.spyOn(console, "warn").mockImplementation(() => undefined); });
afterEach(() => reset(original));

it.each(["staging", "production"])("build %s gagal bila variabel kosong atau meminta mode demo", (profile) => {
  for (const key of ["APP_ENV", "EAS_BUILD_PROFILE"]) {
    expect(() => load({ [key]: profile })).toThrow(/EXPO_PUBLIC_USE_MOCK kosong/);
    expect(() => load({ [key]: profile, EXPO_PUBLIC_USE_MOCK: "" })).toThrow(/kosong/);
    expect(() => load({ [key]: profile, EXPO_PUBLIC_USE_MOCK: "true" })).toThrow(/dihentikan/);
  }
  expect(load({ APP_ENV: profile, EXPO_PUBLIC_USE_MOCK: "false" }).extra.useMock).toBe(false);
});

it("bundle rilis tanpa profile juga wajib mengisi variabel, dan nilai salah ketik ditolak", () => {
  expect(() => load({ NODE_ENV: "production" })).toThrow(/Bundle rilis dihentikan/);
  expect(() => load({ EXPO_PUBLIC_USE_MOCK: "False" })).toThrow(/harus "true" atau "false"/);
  expect(load({ NODE_ENV: "production", EXPO_PUBLIC_USE_MOCK: "true" }).extra.useMock).toBe(true);
});

it("server pengembangan tetap memakai demo secara bawaan", () => {
  expect(load({ NODE_ENV: "development" }).extra.useMock).toBe(true);
});
