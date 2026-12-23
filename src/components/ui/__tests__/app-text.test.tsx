import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { AppText } from "@/components/ui";

const flat = (id: string) => StyleSheet.flatten(screen.getByText(id).props.style);

describe("AppText", () => {
  it("menampilkan children dengan varian body default", async () => {
    await render(<AppText>Halo</AppText>);
    expect(flat("Halo")).toMatchObject({ fontSize: 14, lineHeight: 20 });
  });

  it("varian mengubah ukuran huruf", async () => {
    await render(<AppText variant="amount">Rp 1</AppText>);
    expect(flat("Rp 1")).toMatchObject({ fontSize: 26, lineHeight: 32 });
  });

  it("color, center, dan style kustom diterapkan", async () => {
    await render(<AppText color="#123456" center>Tengah</AppText>);
    expect(flat("Tengah")).toMatchObject({ color: "#123456", textAlign: "center" });
  });

  it("line-height ikut membesar saat fontSize kustom lebih besar", async () => {
    await render(<AppText style={{ fontSize: 28 }}>Besar</AppText>);
    expect(flat("Besar").lineHeight).toBe(40);
  });

  it("lineHeight kustom dipertahankan", async () => {
    await render(<AppText style={{ fontSize: 28, lineHeight: 33 }}>Besar</AppText>);
    expect(flat("Besar").lineHeight).toBe(33);
  });

  it("weight mengganti font family", async () => {
    await render(<><AppText>a</AppText><AppText weight="extrabold">b</AppText></>);
    expect(flat("b").fontFamily).not.toBe(flat("a").fontFamily);
  });
});
