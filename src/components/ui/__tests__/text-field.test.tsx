import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { PhonePrefix, TextField } from "@/components/ui";

describe("TextField", () => {
  it("menampilkan label dan memanggil onChangeText", async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Email" value="" onChangeText={onChangeText} />);
    expect(screen.getByText("Email")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Email"), "a@b.co");
    expect(onChangeText).toHaveBeenCalledWith("a@b.co");
  });

  it("error menggantikan hint", async () => {
    await render(<TextField label="Email" hint="Petunjuk" error="Tidak valid" />);
    expect(screen.getByText("Tidak valid")).toBeTruthy();
    expect(screen.queryByText("Petunjuk")).toBeNull();
  });

  it("hint tampil bila tidak ada error", async () => {
    await render(<TextField label="Email" hint="Petunjuk" />);
    expect(screen.getByText("Petunjuk")).toBeTruthy();
  });

  it("disabled membuat input tidak bisa diedit", async () => {
    await render(<TextField label="Email" disabled />);
    expect(screen.getByLabelText("Email").props.editable).toBe(false);
  });

  it("password: tombol mata membuka dan menyembunyikan teks", async () => {
    await render(<TextField label="Password" password value="rahasia1" />);
    expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText("Tampilkan password"));
    expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByLabelText("Sembunyikan password"));
    expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(true);
  });

  it("counter menampilkan panjang/maxLength", async () => {
    await render(<TextField label="Nama" value="abc" maxLength={10} counter />);
    expect(screen.getByText("3/10")).toBeTruthy();
  });

  it("meneruskan onFocus dan onBlur", async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField label="Nama" onFocus={onFocus} onBlur={onBlur} />);
    await fireEvent(screen.getByLabelText("Nama"), "focus");
    await fireEvent(screen.getByLabelText("Nama"), "blur");
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it("merender prefix dan right", async () => {
    await render(<TextField label="HP" prefix={<Text>PFX</Text>} right={<Text>RGT</Text>} />);
    expect(screen.getByText("PFX")).toBeTruthy();
    expect(screen.getByText("RGT")).toBeTruthy();
  });
});

describe("PhonePrefix", () => {
  it("menampilkan +62", async () => {
    await render(<PhonePrefix />);
    expect(screen.getByText("+62")).toBeTruthy();
  });
});
