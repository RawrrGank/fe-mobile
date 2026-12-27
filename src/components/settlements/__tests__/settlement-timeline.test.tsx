import { router } from "expo-router";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { SettlementUpcoming } from "@/services/settlements";
import type { Settlement } from "@/types";
import { DEFAULT_SCHEDULE, SettlementTimeline, dot } from "../settlement-timeline";

const push = router.push as jest.Mock;
const settlement = (over: Partial<Settlement>): Settlement => ({
  id: "s1", outlet: { id: "o1", name: "Cabang Kota", code: "OTL" }, netAmount: 150000, status: "SUCCESS", transactionCount: 4,
  accountNumberMasked: "****1234", periodEnd: "2026-12-23T04:00:00Z", ...over,
}) as Settlement;
const upcoming = (over: Partial<SettlementUpcoming> = {}): SettlementUpcoming => ({
  scheduleWib: DEFAULT_SCHEDULE, nextSettlementAt: "2026-12-23T07:00:00Z", lastSettlementRunAt: null, account: null,
  pendingCount: 3, pendingGross: 100000, pendingMdr: 700, pendingNet: 99300,
  byOutlet: [{ outlet: { id: "o1", name: "Cabang Kota", code: "OTL" }, pendingCount: 3, pendingGross: 100000, pendingMdr: 700, pendingNet: 99300,
    account: { accountNumberMasked: "****5678", status: "ACTIVE" } as never }],
  ...over,
});
const rp = (n: string) => new RegExp(`Rp\\s?${n}`);

const setup = (props: Partial<Parameters<typeof SettlementTimeline>[0]> = {}) =>
  render(<SettlementTimeline items={[]} schedule={DEFAULT_SCHEDULE} isToday={false} now={new Date("2026-12-23T05:00:00Z")} allOutlets={false} {...props} />);

describe("dot", () => {
  it("mengubah HH:MM menjadi HH.MM", () => {
    expect(dot("14:00")).toBe("14.00");
  });
});

describe("SettlementTimeline", () => {
  beforeEach(() => push.mockClear());

  it("menampilkan lima slot jadwal WIB", async () => {
    await setup();
    for (const slot of ["08.00", "11.00", "14.00", "17.00", "20.00"]) expect(screen.getByText(`${slot} WIB`)).toBeTruthy();
  });

  it("hari lampau tanpa transaksi: semua slot Tidak ada transaksi", async () => {
    await setup();
    expect(screen.getAllByText("Tidak ada transaksi")).toHaveLength(5);
    expect(screen.queryByText("Belum berjalan")).toBeNull();
  });

  it("slot selesai menampilkan total cair dan baris hasil per outlet", async () => {
    await setup({ items: [settlement({})] });
    expect(screen.getByText(/Rp\s?150\.000 cair/)).toBeTruthy();
    expect(screen.getAllByText(rp("150\\.000")).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Berhasil")).toBeTruthy();
    expect(screen.getByText("4 transaksi")).toBeTruthy();
    expect(screen.getByText("ke ••1234")).toBeTruthy();
  });

  it("mode semua outlet menampilkan nama outlet dan jumlah transaksi", async () => {
    await setup({ items: [settlement({})], allOutlets: true });
    expect(screen.getByText("Cabang Kota")).toBeTruthy();
    expect(screen.getByText("4 transaksi · ke ••1234")).toBeTruthy();
  });

  it("rekening tidak ada menampilkan rekening strip", async () => {
    await setup({ items: [settlement({ accountNumberMasked: null })] });
    expect(screen.getByText("ke rekening —")).toBeTruthy();
  });

  it("settlement gagal ditandai Gagal dan slot berstatus Gagal cair", async () => {
    await setup({ items: [settlement({ status: "FAILED" })] });
    expect(screen.getByText("Gagal")).toBeTruthy();
    expect(screen.getByText("Gagal cair")).toBeTruthy();
    expect(screen.getByLabelText(/Cabang Kota, Rp\s?150\.000, gagal/)).toBeTruthy();
  });

  it("slot dengan sukses dan gagal menjumlahkan hanya yang berhasil", async () => {
    await setup({ items: [settlement({ id: "a", netAmount: 100000 }), settlement({ id: "b", netAmount: 50000, status: "FAILED" })] });
    expect(screen.getByText(/Rp\s?100\.000 cair/)).toBeTruthy();
  });

  it("mengetuk baris hasil membuka detail settlement", async () => {
    await setup({ items: [settlement({ id: "abc" })] });
    await fireEvent.press(screen.getByLabelText(/Cabang Kota, Rp\s?150\.000, berhasil/));
    expect(push).toHaveBeenCalledWith({ pathname: "/settlements/[id]", params: { id: "abc" } });
  });

  it("hari ini: slot sebelum berikutnya selesai, berikutnya menunggu, sesudahnya belum berjalan", async () => {
    await setup({ isToday: true, upcoming: upcoming() });
    expect(screen.getByText("14.00 WIB · Berikutnya")).toBeTruthy();
    expect(screen.getByText(/Rp\s?99\.300 menunggu/)).toBeTruthy();
    expect(screen.getAllByText("Belum berjalan")).toHaveLength(2);
    expect(screen.getAllByText("Tidak ada transaksi")).toHaveLength(2);
  });

  it("slot berikutnya menampilkan antrean per outlet dengan label Menunggu", async () => {
    await setup({ isToday: true, upcoming: upcoming() });
    expect(screen.getByText("3 transaksi")).toBeTruthy();
    expect(screen.getByText("ke ••5678")).toBeTruthy();
    expect(screen.getByText("Menunggu")).toBeTruthy();
  });

  it("tanpa antrean slot berikutnya berkata Belum ada transaksi", async () => {
    await setup({ isToday: true, upcoming: upcoming({ pendingCount: 0, pendingNet: 0, byOutlet: [] }) });
    expect(screen.getByText("Belum ada transaksi")).toBeTruthy();
  });

  it("rekening bermasalah menampilkan Perlu tindakan dan tautan Ganti rekening", async () => {
    const bad = upcoming({ byOutlet: [{ outlet: { id: "o9", name: "Cabang Bermasalah", code: "OTL" }, pendingCount: 2, pendingGross: 1, pendingMdr: 0, pendingNet: 5000,
      account: { accountNumberMasked: "****0000", status: "SUSPENDED" } as never }] });
    await setup({ isToday: true, upcoming: bad, allOutlets: true });
    expect(screen.getByText("Perlu tindakan · rekening bermasalah")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Ganti rekening Cabang Bermasalah"));
    expect(push).toHaveBeenCalledWith({ pathname: "/outlets/form", params: { id: "o9", action: "CHANGE_ACCOUNT" } });
  });

  it("tanpa rekening sama sekali juga dianggap bermasalah", async () => {
    const none = upcoming({ byOutlet: [{ outlet: { id: "o9", name: "Tanpa Rekening", code: "OTL" }, pendingCount: 1, pendingGross: 1, pendingMdr: 0, pendingNet: 1000, account: null }] });
    await setup({ isToday: true, upcoming: none });
    expect(screen.getByLabelText("Ganti rekening Tanpa Rekening")).toBeTruthy();
  });

  it("outlet tanpa antrean tidak ditampilkan di slot berikutnya", async () => {
    const idle = upcoming({ byOutlet: [{ outlet: { id: "o2", name: "Sepi", code: "OTL" }, pendingCount: 0, pendingGross: 0, pendingMdr: 0, pendingNet: 0, account: null }] });
    await setup({ isToday: true, upcoming: idle, allOutlets: true });
    expect(screen.queryByText("Sepi")).toBeNull();
  });

  it("hari ini tanpa data upcoming memperlakukan semua slot sebagai selesai", async () => {
    await setup({ isToday: true });
    expect(screen.queryByText("Belum berjalan")).toBeNull();
    expect(screen.queryByText(/Berikutnya/)).toBeNull();
  });

  it("slot berikutnya di luar jadwal diperlakukan sebagai selesai", async () => {
    await setup({ isToday: true, upcoming: upcoming({ nextSettlementAt: "2026-12-23T09:00:00Z" }) });
    expect(screen.queryByText(/Berikutnya/)).toBeNull();
  });
});
