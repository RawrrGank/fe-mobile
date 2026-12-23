import { fireEvent, render, screen } from "@testing-library/react-native";
import { OtpBoxes } from "../otp-boxes";

describe("OtpBoxes", () => {
  it("menampilkan digit pada kotak yang sesuai dan sisanya kosong", async () => {
    await render(<OtpBoxes value="12" onChange={jest.fn()} />);
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByTestId("otp-boxes").props.value).toBe("12");
  });

  it("hanya menyimpan angka dan memotong ke 6 digit", async () => {
    const onChange = jest.fn();
    await render(<OtpBoxes value="" onChange={onChange} />);
    await fireEvent.changeText(screen.getByTestId("otp-boxes"), "12a3-45 6789");
    expect(onChange).toHaveBeenCalledWith("123456");
  });

  it("input hidden tidak bisa diedit saat editable=false", async () => {
    await render(<OtpBoxes value="" onChange={jest.fn()} editable={false} />);
    expect(screen.getByTestId("otp-boxes").props.editable).toBe(false);
  });

  it("memakai autofill kode sekali pakai dan label aksesibilitas", async () => {
    await render(<OtpBoxes value="" onChange={jest.fn()} error />);
    const input = screen.getByLabelText("Kode OTP 6 angka");
    expect(input.props.textContentType).toBe("oneTimeCode");
    expect(input.props.keyboardType).toBe("number-pad");
  });
});
