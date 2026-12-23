import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Outlet } from "@/types";
import { OutletSelect } from "../outlet-select";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const outlets = [
  { id: "o1", name: "Outlet A", status: "ACTIVE" },
  { id: "o2", name: "Outlet B", status: "INACTIVE" },
] as Outlet[];
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;

describe("OutletSelect", () => {
  it("error menampilkan pesan dan tombol coba lagi bila ada retry", async () => {
    const retry = jest.fn();
    await render(wrap(<OutletSelect value={null} onChange={() => undefined} error="Gagal memuat outlet" retry={retry} />));
    expect(screen.getByText("Gagal memuat outlet")).toBeTruthy();
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("error tanpa retry tidak menampilkan tombol", async () => {
    await render(wrap(<OutletSelect value={null} onChange={() => undefined} error="Gagal" />));
    expect(screen.queryByText("Coba lagi")).toBeNull();
  });

  it("memuat saat items belum ada", async () => {
    await render(wrap(<OutletSelect value={null} onChange={() => undefined} />));
    expect(screen.getByLabelText("Memuat outlet")).toBeTruthy();
  });

  it("daftar kosong", async () => {
    await render(wrap(<OutletSelect items={[]} value={null} onChange={() => undefined} />));
    expect(screen.getByText("Outlet belum tersedia")).toBeTruthy();
  });

  it("allowAll tanpa nilai menampilkan Semua outlet, dan memilih 'Semua outlet' mengirim null", async () => {
    const onChange = jest.fn();
    await render(wrap(<OutletSelect allowAll items={outlets} value="o1" onChange={onChange} />));
    expect(screen.getByText("Outlet A")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Outlet"));
    await fireEvent.press(screen.getByText("Semua outlet"));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("outlet nonaktif diberi keterangan dan memilih mengirim id", async () => {
    const onChange = jest.fn();
    await render(wrap(<OutletSelect items={outlets} value="o1" onChange={onChange} />));
    await fireEvent.press(screen.getByLabelText("Outlet"));
    await fireEvent.press(screen.getByText("Outlet B (Nonaktif)"));
    expect(onChange).toHaveBeenCalledWith("o2");
  });

  it("inline menampilkan opsi langsung dan menandai yang dipilih", async () => {
    const onChange = jest.fn();
    await render(wrap(<OutletSelect inline allowAll items={outlets} value={null} onChange={onChange} label="Pilih outlet" />));
    expect(screen.getByText("Pilih outlet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Semua outlet" })).toBeSelected();
    await fireEvent.press(screen.getByText("Outlet A"));
    expect(onChange).toHaveBeenCalledWith("o1");
  });
});
