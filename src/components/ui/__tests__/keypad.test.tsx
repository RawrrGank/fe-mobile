import { fireEvent, render, screen } from "@testing-library/react-native";
import { Keypad } from "@/components/ui";

describe("Keypad", () => {
  it("menampilkan 12 tombol", async () => {
    await render(<Keypad onKey={() => undefined} />);
    expect(screen.getAllByRole("button")).toHaveLength(12);
  });

  it.each(["1", "5", "9", "0", "000"])("menekan %s memanggil onKey", async (key) => {
    const onKey = jest.fn();
    await render(<Keypad onKey={onKey} />);
    await fireEvent.press(screen.getByTestId(`key-${key}`));
    expect(onKey).toHaveBeenCalledWith(key);
  });

  it("tombol hapus berlabel dan mengirim del", async () => {
    const onKey = jest.fn();
    await render(<Keypad onKey={onKey} />);
    await fireEvent.press(screen.getByLabelText("Hapus angka"));
    expect(onKey).toHaveBeenCalledWith("del");
  });

  it("disabled mencegah onKey", async () => {
    const onKey = jest.fn();
    await render(<Keypad onKey={onKey} disabled />);
    await fireEvent.press(screen.getByTestId("key-1"));
    expect(onKey).not.toHaveBeenCalled();
  });
});
