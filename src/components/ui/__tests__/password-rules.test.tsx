import { render, screen } from "@testing-library/react-native";
import { PasswordRules } from "@/components/ui";

describe("PasswordRules", () => {
  it("menampilkan semua aturan", async () => {
    await render(<PasswordRules value="" />);
    expect(screen.getByText("Minimal 8 karakter")).toBeTruthy();
    expect(screen.getByText("Angka")).toBeTruthy();
    expect(screen.getByText("Huruf")).toBeTruthy();
  });

  it("aturan lolos diperbarui mengikuti input", async () => {
    const view = await render(<PasswordRules value="abc" />);
    const colorOf = (t: string) => screen.getByText(t).props.style;
    const before = JSON.stringify(colorOf("Huruf"));
    expect(JSON.stringify(colorOf("Angka"))).not.toBe(before);
    await view.rerender(<PasswordRules value="abc12345" />);
    // setelah semua lolos, ketiga aturan memakai warna yang sama
    expect(JSON.stringify(colorOf("Angka"))).toBe(JSON.stringify(colorOf("Huruf")));
    expect(JSON.stringify(colorOf("Minimal 8 karakter"))).toBe(JSON.stringify(colorOf("Huruf")));
  });
});
