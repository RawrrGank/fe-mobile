import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button } from "@/components/ui";

describe("Button", () => {
  it("memanggil onPress", async () => {
    const onPress = jest.fn();
    await render(<Button title="Simpan" onPress={onPress} />);
    await fireEvent.press(screen.getByText("Simpan"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("disabled tidak memanggil onPress dan menandai state", async () => {
    const onPress = jest.fn();
    await render(<Button title="Simpan" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText("Simpan"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("loading menyembunyikan judul dan mencegah onPress", async () => {
    const onPress = jest.fn();
    await render(<Button title="Simpan" onPress={onPress} loading />);
    expect(screen.queryByText("Simpan")).toBeNull();
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeBusy();
  });

  it("menampilkan judul untuk semua varian dan ukuran", async () => {
    await render(
      <>
        {(["primary", "outline", "dark", "danger", "link"] as const).map((v) => (
          <Button key={v} title={`btn-${v}`} variant={v} size="sm" icon="plus" />
        ))}
      </>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(5);
    expect(screen.getByText("btn-link")).toBeTruthy();
  });
});
