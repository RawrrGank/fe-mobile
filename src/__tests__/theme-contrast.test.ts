import { colors } from "@/theme";

const channel = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** S31: warna yang dipakai untuk teks harus lolos WCAG AA (4,5:1). */
describe.each(["white", "surface"] as const)("kontras teks di atas %s", (background) => {
  it.each(["link", "army", "placeholder", "muted", "text", "danger", "success", "warning"] as const)("%s minimal 4,5:1", (name) => {
    expect(ratio(colors[name], colors[background])).toBeGreaterThanOrEqual(4.5);
  });
});
