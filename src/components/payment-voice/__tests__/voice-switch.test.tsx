import { fireEvent, render, screen } from "@testing-library/react-native";
import { VoiceSwitch } from "../voice-switch";

const props = { title: "Suara pembayaran", subtitle: "Ucapkan nominal saat uang masuk", testID: "sw" };

describe("VoiceSwitch", () => {
  it("menampilkan judul, keterangan, dan nilai switch", async () => {
    await render(<VoiceSwitch {...props} value onChange={jest.fn()} />);
    expect(screen.getByText("Suara pembayaran")).toBeTruthy();
    expect(screen.getByText("Ucapkan nominal saat uang masuk")).toBeTruthy();
    expect(screen.getByTestId("sw").props.value).toBe(true);
  });

  it("mengubah switch memanggil onChange dengan nilai baru", async () => {
    const onChange = jest.fn();
    await render(<VoiceSwitch {...props} value={false} onChange={onChange} />);
    await fireEvent(screen.getByTestId("sw"), "valueChange", true);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("disabled menampilkan switch mati walau value true dan memberi hint", async () => {
    await render(<VoiceSwitch {...props} value disabled onChange={jest.fn()} />);
    const sw = screen.getByTestId("sw");
    expect(sw.props.value).toBe(false);
    expect(sw.props.disabled).toBe(true);
    expect(sw.props.accessibilityHint).toBe(props.subtitle);
  });
});
