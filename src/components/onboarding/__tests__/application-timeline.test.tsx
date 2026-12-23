import { render, screen } from "@testing-library/react-native";
import type { Application } from "@/services/onboarding";
import { ApplicationTimeline } from "../application-timeline";

const app = (status: Application["status"], statusHistory?: Application["statusHistory"]) =>
  ({ id: "a1", status, statusHistory }) as Application;

describe("ApplicationTimeline", () => {
  it("tanpa riwayat dan status tanpa langkah berikutnya tidak merender apa pun", async () => {
    await render(<ApplicationTimeline application={app("APPROVED", [])} />);
    expect(screen.queryByText("Perjalanan pengajuan")).toBeNull();
  });

  it("DRAFT menampilkan langkah kirim sebagai berikutnya", async () => {
    await render(<ApplicationTimeline application={app("DRAFT", [{ status: "DRAFT", at: "2026-12-20T03:00:00Z" }])} />);
    expect(screen.getByText("Perjalanan pengajuan")).toBeTruthy();
    expect(screen.getByText("Draft dibuat")).toBeTruthy();
    expect(screen.getByText("Pengajuan dikirim")).toBeTruthy();
    expect(screen.getByText("Setelah data dan berkasmu lengkap")).toBeTruthy();
  });

  it("SUBMITTED menambah tahap menunggu dengan estimasi dan hasil pengajuan", async () => {
    await render(<ApplicationTimeline application={app("SUBMITTED", [{ status: "SUBMITTED", at: "2026-12-21T03:00:00Z" }])} />);
    expect(screen.getByText("Menunggu ditinjau")).toBeTruthy();
    expect(screen.getByText("Biasanya 1–2 hari kerja")).toBeTruthy();
    expect(screen.getByText("Hasil pengajuan")).toBeTruthy();
    expect(screen.getByText(/WIB/)).toBeTruthy();
  });

  it("SUBMITTED memakai catatan terakhir sebagai keterangan tahap menunggu", async () => {
    await render(<ApplicationTimeline application={app("SUBMITTED", [{ status: "SUBMITTED", at: "2026-12-21T03:00:00Z", note: "Antrean padat" }])} />);
    expect(screen.getByText("Antrean padat")).toBeTruthy();
    expect(screen.queryByText("Biasanya 1–2 hari kerja")).toBeNull();
  });

  it("riwayat diurutkan menurut waktu", async () => {
    await render(<ApplicationTimeline application={app("IN_REVIEW", [
      { status: "IN_REVIEW", at: "2026-12-22T03:00:00Z" },
      { status: "SUBMITTED", at: "2026-12-21T03:00:00Z" },
    ])} />);
    const titles = screen.getAllByText(/Pengajuan dikirim|Mulai ditinjau/).map((node) => node.props.children);
    expect(titles).toEqual(["Pengajuan dikirim", "Mulai ditinjau"]);
  });

  it("NEED_REVISION menyembunyikan catatan terakhir tapi menampilkan catatan lama, plus langkah tinjau ulang", async () => {
    await render(<ApplicationTimeline application={app("NEED_REVISION", [
      { status: "SUBMITTED", at: "2026-12-21T03:00:00Z", note: "Catatan lama" },
      { status: "NEED_REVISION", at: "2026-12-22T03:00:00Z", note: "Foto KTP buram" },
    ])} />);
    expect(screen.getByText("Catatan lama")).toBeTruthy();
    expect(screen.queryByText("Foto KTP buram")).toBeNull();
    expect(screen.getByText("Ditinjau ulang")).toBeTruthy();
    expect(screen.getByText("Perlu diperbaiki")).toBeTruthy();
  });

  it("REJECTED menampilkan judul tidak disetujui tanpa langkah berikutnya", async () => {
    await render(<ApplicationTimeline application={app("REJECTED", [{ status: "REJECTED", at: "2026-12-22T03:00:00Z" }])} />);
    expect(screen.getByText("Tidak disetujui")).toBeTruthy();
    expect(screen.queryByText("Hasil pengajuan")).toBeNull();
  });
});
