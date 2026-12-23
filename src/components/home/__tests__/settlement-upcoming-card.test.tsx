import { render, screen } from "@testing-library/react-native";
import type { SettlementUpcoming } from "@/services/settlements";
import { SettlementUpcomingCard } from "../settlement-upcoming-card";

const fetchedAt = new Date("2026-12-23T03:00:00Z");
const upcoming = (over: Partial<SettlementUpcoming> = {}): SettlementUpcoming => ({
  pendingCount: 2,
  pendingGross: 52000,
  pendingMdr: 364,
  pendingNet: 51636,
  scheduleWib: ["09.00", "16.00"],
  nextSettlementAt: "2026-12-23T09:00:00Z",
  lastSettlementRunAt: null,
  account: { accountNumberMasked: "******1234", status: "ACTIVE" } as SettlementUpcoming["account"],
  byOutlet: [],
  ...over,
});

describe("SettlementUpcomingCard", () => {
  it("hari yang sama: hanya jam WIB", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming()} fetchedAt={fetchedAt} />);
    expect(screen.getByRole("header")).toHaveTextContent("Settlement berikutnya 16:00 WIB");
  });

  it("hari berbeda menyertakan tanggal", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming({ nextSettlementAt: "2026-12-24T02:00:00Z" })} fetchedAt={fetchedAt} />);
    expect(screen.getByRole("header")).toHaveTextContent(/24 Des 2026 · 09:00 WIB/);
  });

  it("ada dana menunggu: nominal dan rekening tujuan", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming()} fetchedAt={fetchedAt} />);
    expect(screen.getByText("Rp51.636 menunggu dikirim ke BNI ••1234")).toBeTruthy();
  });

  it("tidak ada dana menunggu", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming({ pendingCount: 0, pendingNet: 0 })} fetchedAt={fetchedAt} />);
    expect(screen.getByText("Belum ada dana menunggu pencairan ke BNI ••1234.")).toBeTruthy();
  });

  it("rekening belum terhubung", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming({ account: null })} fetchedAt={fetchedAt} />);
    expect(screen.getByText("Rp51.636 menunggu pencairan. Rekening pencairan belum terhubung.")).toBeTruthy();
  });

  it("rekening nonaktif", async () => {
    await render(<SettlementUpcomingCard upcoming={upcoming({ account: { accountNumberMasked: "******1234", status: "INACTIVE" } as SettlementUpcoming["account"] })} fetchedAt={fetchedAt} />);
    expect(screen.getByText("Rp51.636 menunggu pencairan. Rekening BNI ••1234 nonaktif.")).toBeTruthy();
  });

  it("semua outlet: ringkasan dan rincian per outlet", async () => {
    await render(
      <SettlementUpcomingCard
        allOutlets
        fetchedAt={fetchedAt}
        upcoming={upcoming({
          byOutlet: [
            { outlet: { id: "o1", name: "Outlet A" }, pendingCount: 1, pendingGross: 1, pendingMdr: 0, pendingNet: 30000, account: { accountNumberMasked: "******1111", status: "ACTIVE" } },
            { outlet: { id: "o2", name: "Outlet B" }, pendingCount: 1, pendingGross: 1, pendingMdr: 0, pendingNet: 21636, account: null },
          ] as SettlementUpcoming["byOutlet"],
        })}
      />,
    );
    expect(screen.getByText("Rp51.636 menunggu pencairan dari 2 transaksi.")).toBeTruthy();
    expect(screen.getByText("Outlet A")).toBeTruthy();
    expect(screen.getByText("Rp30.000 · ******1111")).toBeTruthy();
    expect(screen.getByText("Rp21.636 · Rekening belum terhubung")).toBeTruthy();
  });
});
