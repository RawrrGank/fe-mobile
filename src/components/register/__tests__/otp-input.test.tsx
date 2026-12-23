import { fireEvent, render, screen } from "@testing-library/react-native";
import { OtpInput } from "../otp-input";

describe("OtpInput", () => {
  it("menampilkan nilai dan memakai keyboard angka dengan batas 6 digit", async () => {
    await render(<OtpInput value="123" onChange={jest.fn()} />);
    const input = screen.getByTestId("otp-input");
    expect(input.props.value).toBe("123");
    expect(input.props.keyboardType).toBe("number-pad");
    expect(input.props.maxLength).toBe(6);
    expect(screen.getByLabelText("Kode OTP 6 digit")).toBeTruthy();
  });

  it("mengetik memanggil onChange dengan teks baru", async () => {
    const onChange = jest.fn();
    await render(<OtpInput value="" onChange={onChange} />);
    await fireEvent.changeText(screen.getByTestId("otp-input"), "4821");
    expect(onChange).toHaveBeenCalledWith("4821");
  });

  it("fokus dan blur tidak membuat komponen error", async () => {
    await render(<OtpInput value="" onChange={jest.fn()} />);
    const input = screen.getByTestId("otp-input");
    await fireEvent(input, "focus");
    await fireEvent(input, "blur");
    expect(screen.getByTestId("otp-input")).toBeTruthy();
  });
});
