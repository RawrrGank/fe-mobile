import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SelectField } from "@/components/ui";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const options = [
  { value: "jkt", label: "Jakarta" },
  { value: "bdg", label: "Bandung" },
];
const setup = (props: Partial<React.ComponentProps<typeof SelectField>> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <SelectField label="Kota" value="" options={options} onChange={() => undefined} {...props} />
    </SafeAreaProvider>,
  );

describe("SelectField", () => {
  it("tanpa nilai menampilkan placeholder default", async () => {
    await setup();
    expect(screen.getByText("Pilih kota")).toBeTruthy();
  });

  it("placeholder kustom", async () => {
    await setup({ placeholder: "Belum dipilih" });
    expect(screen.getByText("Belum dipilih")).toBeTruthy();
  });

  it("menampilkan label opsi terpilih", async () => {
    await setup({ value: "bdg" });
    expect(screen.getByText("Bandung")).toBeTruthy();
  });

  it("membuka sheet dan memilih opsi memanggil onChange lalu menutup", async () => {
    const onChange = jest.fn();
    await setup({ onChange });
    expect(screen.queryByText("Jakarta")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Kota"));
    await fireEvent.press(screen.getByText("Jakarta"));
    expect(onChange).toHaveBeenCalledWith("jkt");
    expect(screen.queryByText("Jakarta")).toBeNull();
  });

  it("disabled tidak membuka sheet", async () => {
    await setup({ disabled: true });
    await fireEvent.press(screen.getByLabelText("Kota"));
    expect(screen.queryByText("Jakarta")).toBeNull();
  });

  it("menampilkan error", async () => {
    await setup({ error: "Wajib dipilih" });
    expect(screen.getByText("Wajib dipilih")).toBeTruthy();
  });
});
