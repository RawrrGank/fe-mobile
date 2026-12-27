import { buildQrPoster } from "../qr-poster";

const graphic = { size: 33, path: "M4,4h1v1h-1z" };
const texts = (outletName: string) =>
  buildQrPoster(graphic, { merchantName: "WARUNG BUDI", outletName, nmid: "ID123" }).lines.map((line) => line.text);

describe("buildQrPoster", () => {
  it("tidak mengulang nama outlet yang sama dengan nama merchant", () => {
    expect(texts("Warung Budi")).toEqual(expect.arrayContaining(["WARUNG BUDI", "NMID: ID123", "Cara bayar"]));
    expect(texts("Warung Budi")).not.toContain("Warung Budi");
  });

  it("menampilkan nama outlet yang berbeda", () => {
    expect(texts("Cabang Tebet")).toContain("Cabang Tebet  ·  NMID: ID123");
  });
});
