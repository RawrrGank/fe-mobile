import { fireEvent, render, screen } from "@testing-library/react-native";
import { Segmented } from "@/components/ui";

const options = [
  { value: "a", label: "Satu" },
  { value: "b", label: "Dua" },
] as const;

describe("Segmented", () => {
  it("menandai opsi aktif", async () => {
    await render(<Segmented options={options} value="b" onChange={() => undefined} label="Pilihan" />);
    expect(screen.getByRole("tab", { name: "Dua" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Satu" })).not.toBeSelected();
  });

  it("onChange dipanggil dengan nilai yang benar", async () => {
    const onChange = jest.fn();
    await render(<Segmented options={options} value="a" onChange={onChange} />);
    await fireEvent.press(screen.getByText("Dua"));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});
