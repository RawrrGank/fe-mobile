import { fireEvent, render, screen } from "@testing-library/react-native";
import { RangeCalendar } from "@/components/ui";

const MIN = "2026-01-01";
const MAX = "2026-12-23";

describe("RangeCalendar", () => {
  it("bulan awal mengikuti dateTo, lalu dateFrom, lalu max", async () => {
    const view = await render(<RangeCalendar value={{ dateFrom: "2026-03-10", dateTo: "2026-04-02" }} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByText("April 2026")).toBeTruthy();
    await view.rerender(<RangeCalendar key="a" value={{ dateFrom: "2026-03-10", dateTo: null }} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByText("Maret 2026")).toBeTruthy();
    await view.rerender(<RangeCalendar key="b" value={null} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByText("Desember 2026")).toBeTruthy();
  });

  it("tanpa nilai: tap pertama menetapkan awal", async () => {
    const onChange = jest.fn();
    await render(<RangeCalendar value={null} min={MIN} max={MAX} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("cal-2026-12-10"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: "2026-12-10", dateTo: null });
  });

  it("tap kedua setelah awal menetapkan akhir", async () => {
    const onChange = jest.fn();
    await render(<RangeCalendar value={{ dateFrom: "2026-12-05", dateTo: null }} min={MIN} max={MAX} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("cal-2026-12-12"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: "2026-12-05", dateTo: "2026-12-12" });
  });

  it("tap sebelum awal memulai ulang rentang", async () => {
    const onChange = jest.fn();
    await render(<RangeCalendar value={{ dateFrom: "2026-12-05", dateTo: null }} min={MIN} max={MAX} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("cal-2026-12-01"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: "2026-12-01", dateTo: null });
  });

  it("tap saat rentang sudah lengkap memulai rentang baru", async () => {
    const onChange = jest.fn();
    await render(<RangeCalendar value={{ dateFrom: "2026-12-05", dateTo: "2026-12-08" }} min={MIN} max={MAX} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("cal-2026-12-15"));
    expect(onChange).toHaveBeenCalledWith({ dateFrom: "2026-12-15", dateTo: null });
  });

  it("hari di luar min-max dinonaktifkan", async () => {
    const onChange = jest.fn();
    await render(<RangeCalendar value={null} min={MIN} max={MAX} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("cal-2026-12-28"));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("cal-2026-12-28")).toBeDisabled();
  });

  it("label hari menandai awal dan akhir", async () => {
    await render(<RangeCalendar value={{ dateFrom: "2026-12-05", dateTo: "2026-12-08" }} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByLabelText("5 Desember 2026, awal")).toBeTruthy();
    expect(screen.getByLabelText("8 Desember 2026, akhir")).toBeTruthy();
  });

  it("navigasi bulan; berikutnya nonaktif di bulan max", async () => {
    await render(<RangeCalendar value={null} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByTestId("cal-next")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("cal-prev"));
    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByTestId("cal-next")).toBeEnabled();
    await fireEvent.press(screen.getByTestId("cal-next"));
    expect(screen.getByText("Desember 2026")).toBeTruthy();
  });

  it("sebelumnya nonaktif di bulan min", async () => {
    await render(<RangeCalendar value={{ dateFrom: "2026-01-10", dateTo: null }} min={MIN} max={MAX} onChange={() => undefined} />);
    expect(screen.getByText("Januari 2026")).toBeTruthy();
    expect(screen.getByTestId("cal-prev")).toBeDisabled();
  });

  it("melewati pergantian tahun", async () => {
    await render(<RangeCalendar value={{ dateFrom: "2025-12-10", dateTo: null }} min="2025-06-01" max={MAX} onChange={() => undefined} />);
    await fireEvent.press(screen.getByTestId("cal-next"));
    expect(screen.getByText("Januari 2026")).toBeTruthy();
  });
});
