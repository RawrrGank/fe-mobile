import { render, screen } from "@testing-library/react-native";
import { ScheduleStepper } from "@/components/ui";

const times = ["09.00", "12.00", "15.00", "18.00"];

describe("ScheduleStepper", () => {
  it("menampilkan semua jam dan label berikutnya", async () => {
    await render(<ScheduleStepper times={times} nextTime="15.00" />);
    times.forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    expect(screen.getByText("berikutnya")).toBeTruthy();
  });

  it("label aksesibilitas membedakan selesai, berikutnya, dan menyusul", async () => {
    await render(<ScheduleStepper times={times} nextTime="12.00" />);
    expect(
      screen.getByLabelText("Jadwal settlement WIB: 09.00 selesai, 12.00 berikutnya, 15.00 menyusul, 18.00 menyusul"),
    ).toBeTruthy();
  });

  it("tanpa nextTime semua jadwal selesai", async () => {
    await render(<ScheduleStepper times={times} />);
    expect(screen.queryByText("berikutnya")).toBeNull();
    expect(screen.getByLabelText(/09\.00 selesai.*18\.00 selesai/)).toBeTruthy();
  });

  it("showNextLabel=false menyembunyikan teks berikutnya", async () => {
    await render(<ScheduleStepper times={times} nextTime="12.00" showNextLabel={false} />);
    expect(screen.queryByText("berikutnya")).toBeNull();
  });
});
