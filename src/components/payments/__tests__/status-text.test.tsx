import { render, screen } from "@testing-library/react-native";
import { StatusText, statusColor } from "../status-text";
import { statusLabel, type Status } from "@/services/payments";

const statuses = Object.keys(statusLabel) as Status[];

describe("StatusText", () => {
  it.each(statuses)("menampilkan teks untuk status %s", async (status) => {
    await render(<StatusText status={status} />);
    expect(screen.getByText(statusLabel[status])).toBeTruthy();
  });

  it("label kustom menggantikan teks bawaan", async () => {
    await render(<StatusText status="SUCCESS" label="Lunas" />);
    expect(screen.getByText("Lunas")).toBeTruthy();
    expect(screen.queryByText("Berhasil")).toBeNull();
  });

  it("setiap status punya warna dan status berbeda arti punya warna berbeda", () => {
    statuses.forEach((s) => expect(statusColor[s]).toBeTruthy());
    expect(statusColor.SUCCESS).not.toBe(statusColor.EXPIRED);
    expect(statusColor.PENDING).not.toBe(statusColor.SUCCESS);
  });
});
