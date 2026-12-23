import { fireEvent, render, screen } from "@testing-library/react-native";
import { QrisFab } from "@/components/ui";

describe("QrisFab", () => {
  it("menampilkan label dan memanggil onPress", async () => {
    const onPress = jest.fn();
    await render(<QrisFab label="Terima QRIS" onPress={onPress} testID="fab" />);
    await fireEvent.press(screen.getByRole("button", { name: "Terima QRIS" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("fab")).toBeTruthy();
  });
});
