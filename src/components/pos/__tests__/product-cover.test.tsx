import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ProductCover } from "../product-cover";

describe("ProductCover", () => {
  it("tanpa gambar tidak merender apa pun", async () => {
    await render(<ProductCover />);
    expect(screen.toJSON()).toBeNull();
    await screen.rerender(<ProductCover images={[]} />);
    expect(screen.toJSON()).toBeNull();
  });

  it("memakai gambar posisi 1 sebagai sampul", async () => {
    await render(<ProductCover images={[{ id: "b", url: "https://x/b.jpg", position: 2 }, { id: "a", url: "https://x/a.jpg", position: 1 }]} />);
    const tree = JSON.stringify(screen.toJSON());
    expect(tree).toContain("a.jpg");
    expect(tree).not.toContain("b.jpg");
  });

  it("tanpa posisi 1 jatuh ke gambar pertama", async () => {
    await render(<ProductCover images={[{ id: "b", url: "https://x/b.jpg", position: 2 }, { id: "c", url: "https://x/c.jpg", position: 3 }]} />);
    expect(JSON.stringify(screen.toJSON())).toContain("b.jpg");
  });

  it("dimmed menurunkan opasitas gambar", async () => {
    await render(<ProductCover dimmed images={[{ id: "a", url: "https://x/a.jpg", position: 1 }]} />);
    expect(JSON.stringify(StyleSheet.flatten(screen.toJSON() as never))).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).toContain("0.45");
  });
});
