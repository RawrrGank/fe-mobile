import { render } from "@testing-library/react-native";
import { Icon, Logo } from "@/components/ui";

describe("Icon", () => {
  it("merender nama valid tanpa error", async () => {
    await expect(render(<Icon name="bell" size={24} color="#000" />)).resolves.toBeDefined();
  });

  it("menerima ukuran dan strokeWidth kustom", async () => {
    await expect(render(<Icon name="check" size={10} strokeWidth={3} />)).resolves.toBeDefined();
  });
});

describe("Logo", () => {
  it.each(["horizontal", "stacked", "white"] as const)("merender varian %s dengan label aksesibilitas", async (variant) => {
    const { getByLabelText } = await render(<Logo variant={variant} width={100} />);
    expect(getByLabelText("wondr merchant")).toBeTruthy();
  });
});
