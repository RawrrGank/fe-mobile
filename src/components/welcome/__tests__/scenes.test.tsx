import { render, screen } from "@testing-library/react-native";
import { AnalyticsScene, OutletScene, QrisScene, RATIO, StockScene } from "../scenes";

describe("welcome scenes", () => {
  it.each([["QrisScene", QrisScene], ["StockScene", StockScene], ["OutletScene", OutletScene], ["AnalyticsScene", AnalyticsScene]])(
    "%s merender ilustrasi dengan deskripsi aksesibilitas", async (_name, Scene) => {
      await render(<Scene width={300} />);
      const svg = screen.toJSON() as { props: { accessibilityRole?: string; accessibilityLabel?: string } };
      expect(svg.props.accessibilityRole).toBe("image");
      expect(svg.props.accessibilityLabel).toBeTruthy();
    });

  it("RATIO sesuai kanvas 300 x 232", () => {
    expect(RATIO).toBeCloseTo(232 / 300);
  });
});
