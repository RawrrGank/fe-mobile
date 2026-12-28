import { ApiError, http, NetworkError } from "@/services/http";
import type * as Analytics from "@/services/product-analytics";
import { MAX_QUEUE, useProductAnalyticsStore as store } from "@/store/product-analytics-store";

jest.mock("@/services/http", () => ({ ...jest.requireActual("@/services/http"), useMock: false, http: jest.fn() }));

const send = jest.mocked(http);
let api: typeof Analytics;
let now = Date.parse("2026-12-28T00:00:00Z");

beforeAll(() => {
  process.env.EXPO_PUBLIC_PRODUCT_ANALYTICS_ENABLED = "true";
  api = require("@/services/product-analytics") as typeof Analytics;
});
afterAll(() => { delete process.env.EXPO_PUBLIC_PRODUCT_ANALYTICS_ENABLED; });
beforeEach(() => {
  // Tiap tes maju satu jam agar jeda coba ulang dari tes sebelumnya sudah lewat.
  now += 3_600_000;
  jest.useFakeTimers({ now });
  send.mockReset().mockResolvedValue(undefined);
  store.setState({ optedOut: false, queue: [] });
});
afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });

it("mengirim pola rute tanpa token dan mengosongkan antrean", async () => {
  api.trackScreen(["(main)", "transactions", "[id]"], "OWNER");
  api.trackScreen(["(main)", "transactions", "[id]"], "OWNER"); // layar sama tidak dihitung dua kali
  await api.flushProductAnalytics();
  const [path, options] = send.mock.calls[0];
  expect(path).toBe("/telemetry/events");
  expect(options).not.toHaveProperty("token");
  expect(options?.body).toMatchObject({ events: [{ name: "screen_view", role: "OWNER", screen: "/transactions/[id]", props: {} }] });
  expect((options?.body as { events: unknown[] }).events).toHaveLength(1);
  expect(store.getState().queue).toEqual([]);
});

it("menyimpan antrean saat jaringan putus dan menunggu sebelum mencoba lagi", async () => {
  send.mockRejectedValue(new NetworkError());
  api.track("pos_activated");
  await api.flushProductAnalytics();
  await api.flushProductAnalytics();
  expect(send).toHaveBeenCalledTimes(1);
  expect(store.getState().queue).toHaveLength(1);

  send.mockResolvedValue(undefined);
  jest.setSystemTime(now + 6 * 60_000);
  await api.flushProductAnalytics();
  expect(store.getState().queue).toEqual([]);
});

it("membuang kiriman yang ditolak permanen", async () => {
  send.mockRejectedValue(new ApiError(400, "Tidak valid"));
  api.track("pos_activated");
  await api.flushProductAnalytics();
  expect(store.getState().queue).toEqual([]);
});

it("tidak mencatat setelah dimatikan, dan ID pemasangan berganti", () => {
  const before = store.getState().installId;
  api.track("pos_activated");
  store.getState().setOptedOut(true);
  api.track("pos_activated");
  expect(store.getState().queue).toEqual([]);
  expect(store.getState().installId).not.toBe(before);
});

it("membatasi antrean dan membuang yang terlama", () => {
  const event = { name: "pos_activated", at: "", sessionId: "s", role: "OWNER", screen: "/", props: {} } as const;
  for (let i = 0; i <= MAX_QUEUE; i += 1) store.getState().enqueue({ ...event, id: String(i) });
  expect(store.getState().queue).toHaveLength(MAX_QUEUE);
  expect(store.getState().queue[0].id).toBe("1");
});

it("checkout mencatat kode galat, bukan pesannya, dan meneruskan galat asli", async () => {
  const failure = new ApiError(409, "Stok Kopi Budi kurang", "INSUFFICIENT_STOCK");
  await expect(api.trackCheckout("CASH", Promise.reject(failure))).rejects.toBe(failure);
  await api.trackCheckout("QRIS", Promise.resolve({ status: "PENDING" }));
  expect(store.getState().queue.map(({ name, props }) => [name, props])).toEqual([
    ["checkout_failed", { method: "CASH", reason: "INSUFFICIENT_STOCK" }],
    ["checkout_succeeded", { method: "QRIS", status: "PENDING" }],
  ]);
  expect(JSON.stringify(store.getState().queue)).not.toContain("Budi");
});

it("sesi baru setelah ditinggal lebih dari 30 menit", () => {
  api.track("pos_activated");
  api.onAppStateChange(false, now);
  api.onAppStateChange(true, now + 60_000);
  api.track("pos_activated");
  api.onAppStateChange(false, now);
  api.onAppStateChange(true, now + 31 * 60_000);
  api.track("pos_activated");
  const [a, b, c] = store.getState().queue.map(({ sessionId }) => sessionId);
  expect(a).toBe(b);
  expect(c).not.toBe(a);
});
