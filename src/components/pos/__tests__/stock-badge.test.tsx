import { render, screen } from "@testing-library/react-native";
import { StockBadge } from "../stock-badge";

describe("StockBadge", () => {
  it("stok tak terbatas", async () => {
    await render(<StockBadge product={{ unlimitedStock: true }} />);
    expect(screen.getByText("Tanpa stok")).toBeTruthy();
  });

  it.each([0, -2, undefined])("habis saat stok %s", async (stockCurrent) => {
    await render(<StockBadge product={{ unlimitedStock: false, stockCurrent }} />);
    expect(screen.getByText("Habis")).toBeTruthy();
  });

  it("menampilkan jumlah stok aman", async () => {
    await render(<StockBadge product={{ unlimitedStock: false, stockCurrent: 12, minStockThreshold: 5 }} />);
    expect(screen.getByText("Stok 12")).toBeTruthy();
  });

  it("stok menipis (<= batas) tetap menampilkan jumlah", async () => {
    await render(<StockBadge product={{ unlimitedStock: false, stockCurrent: 5, minStockThreshold: 5 }} />);
    expect(screen.getByText("Stok 5")).toBeTruthy();
  });

  it("tanpa batas minimum tampil sebagai stok biasa", async () => {
    await render(<StockBadge product={{ unlimitedStock: false, stockCurrent: 1, minStockThreshold: null }} />);
    expect(screen.getByText("Stok 1")).toBeTruthy();
  });
});
