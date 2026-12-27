import { setStringAsync } from "expo-clipboard";
import { Share } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PasswordReveal } from "../password-reveal";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const copy = setStringAsync as jest.Mock;

const setup = async (props: Partial<Parameters<typeof PasswordReveal>[0]> = {}) => {
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <PasswordReveal visible onClose={onClose} title="Kasir dibuat" username="kasir01" password="Rahasia#123" {...props} />
    </SafeAreaProvider>,
  );
  return { onClose };
};

describe("PasswordReveal", () => {
  beforeEach(() => copy.mockReset());

  it("menampilkan judul, peringatan, username, dan password awal", async () => {
    await setup();
    expect(screen.getByText("Kasir dibuat")).toBeTruthy();
    expect(screen.getByText("Catat dan berikan ke kasir sekarang. Password ini tidak bisa dilihat lagi.")).toBeTruthy();
    expect(screen.getByText("kasir01")).toBeTruthy();
    expect(screen.getByText("Rahasia#123")).toBeTruthy();
    expect(screen.getByText("Kasir wajib mengganti password ini saat login pertama.")).toBeTruthy();
  });

  it("tanpa password menampilkan tanda strip", async () => {
    await setup({ password: undefined });
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.queryByLabelText("Salin password awal")).toBeNull();
  });

  it("tanpa username baris username tidak muncul", async () => {
    await setup({ username: undefined });
    expect(screen.queryByLabelText("Salin username")).toBeNull();
  });

  it("menyalin password menandai sukses dan menandai data sensitif untuk Android", async () => {
    copy.mockResolvedValue(true);
    await setup();
    await fireEvent.press(screen.getByLabelText("Salin password awal"));
    expect(copy).toHaveBeenCalledWith("Rahasia#123", { android: { isSensitive: true } });
    expect(screen.getByLabelText("Salin password awal").props.accessibilityHint).toBe("Sudah disalin");
  });

  it("username tidak ditandai sensitif", async () => {
    copy.mockResolvedValue(true);
    await setup();
    await fireEvent.press(screen.getByLabelText("Salin username"));
    expect(copy).toHaveBeenCalledWith("kasir01", { android: { isSensitive: false } });
  });

  it("gagal menyalin (false atau error) menampilkan Gagal menyalin", async () => {
    copy.mockResolvedValue(false);
    await setup();
    await fireEvent.press(screen.getByLabelText("Salin password awal"));
    expect(screen.getByText("Gagal menyalin")).toBeTruthy();
    copy.mockRejectedValue(new Error("x"));
    await fireEvent.press(screen.getByLabelText("Salin username"));
    expect(screen.getAllByText("Gagal menyalin").length).toBe(2);
  });

  it("menampilkan kode outlet dan membagikan tiga data masuk setelah peringatan (S15)", async () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" } as never);
    await setup({ outlet: { name: "Kemang", code: "K7Q2-01" } });
    expect(screen.getByText("k7q2-01")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-password-share"));
    expect(share).not.toHaveBeenCalled();
    expect(screen.getByText(/Pesan ini berisi password/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-password-share"));
    const message = (share.mock.calls[0][0] as { message: string }).message;
    for (const part of ["Kemang", "k7q2-01", "kasir01", "Rahasia#123"]) expect(message).toContain(part);
    share.mockRestore();
  });

  it("Sudah dicatat memanggil onClose", async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByTestId("btn-password-noted"));
    expect(onClose).toHaveBeenCalled();
  });

  it("tidak bisa ditutup dengan mengetuk luar sheet", async () => {
    await setup();
    expect(screen.queryByLabelText("Tutup")).toBeNull();
  });

  it("saat tidak terlihat, kredensial tidak dirender", async () => {
    await setup({ visible: false });
    expect(screen.queryByText("Rahasia#123")).toBeNull();
  });
});
