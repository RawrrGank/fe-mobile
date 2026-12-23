import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { PhotoCard } from "../photo-card";

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  CameraType: { front: "front", back: "back" },
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: "compatible" },
}));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("expo-file-system", () => ({ File: jest.fn().mockImplementation(() => ({ size: 0 })) }));
jest.mock("expo-image", () => ({ Image: "Image" }));

const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;
const docPicker = DocumentPicker as jest.Mocked<typeof DocumentPicker>;
const base = { title: "Foto KTP", hint: "Pastikan teks terbaca", showExamples: false, testKey: "ktp", onChange: jest.fn() };

const asset = (over: object = {}) => ({ canceled: false, assets: [{ uri: "file://a.jpg", fileName: "a.jpg", fileSize: 1000, mimeType: "image/jpeg", ...over }] });

describe("PhotoCard", () => {
  let alert: jest.SpyInstance;
  beforeEach(() => {
    jest.clearAllMocks();
    alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  });

  it("belum ada foto: judul, petunjuk, dan tombol ambil foto", async () => {
    await render(<PhotoCard {...base} />);
    expect(screen.getByText("Foto KTP")).toBeTruthy();
    expect(screen.getByText("Pastikan teks terbaca")).toBeTruthy();
    expect(screen.getByText("Ambil Foto")).toBeTruthy();
    expect(screen.queryByText("Hapus pilihan")).toBeNull();
  });

  it("sudah ada foto: nama file, ukuran, tersimpan, dan tombol ambil ulang", async () => {
    await render(<PhotoCard {...base} photo={{ uri: "file://a.jpg", fileName: "ktp.jpg", sizeBytes: 2048, mimeType: "image/jpeg" }} onRemove={jest.fn()} />);
    expect(screen.getByText("ktp.jpg")).toBeTruthy();
    expect(screen.getByText(/tersimpan/)).toBeTruthy();
    expect(screen.getByText("Ambil ulang foto")).toBeTruthy();
    expect(screen.queryByText("Pastikan teks terbaca")).toBeNull();
  });

  it("fixRequired menampilkan kembali keadaan ambil foto", async () => {
    await render(<PhotoCard {...base} fixRequired photo={{ uri: "u", fileName: "ktp.jpg", sizeBytes: 10, mimeType: "image/jpeg" }} />);
    expect(screen.getByText("Pastikan teks terbaca")).toBeTruthy();
    expect(screen.getByText("Ambil Foto")).toBeTruthy();
  });

  it("Hapus pilihan memanggil onRemove", async () => {
    const onRemove = jest.fn();
    await render(<PhotoCard {...base} onRemove={onRemove} photo={{ uri: "u", fileName: "ktp.jpg", sizeBytes: 10, mimeType: "image/jpeg" }} />);
    await fireEvent.press(screen.getByText("Hapus pilihan"));
    expect(onRemove).toHaveBeenCalled();
  });

  it("menampilkan error dan menonaktifkan tombol saat disabled", async () => {
    await render(<PhotoCard {...base} error="Foto wajib diunggah" disabled />);
    expect(screen.getByText("Foto wajib diunggah")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-photo-ktp"));
    expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it("izin kamera ditolak menampilkan alert dan tidak membuka kamera", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await render(<PhotoCard {...base} />);
    await fireEvent.press(screen.getByTestId("btn-photo-ktp"));
    await act(async () => {});
    expect(alert).toHaveBeenCalledWith("Izin kamera dibutuhkan", expect.any(String), expect.any(Array));
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it("kamera berhasil memanggil onChange dengan data foto", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchCameraAsync.mockResolvedValue(asset() as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("btn-photo-ktp"));
    await act(async () => {});
    expect(onChange).toHaveBeenCalledWith({ uri: "file://a.jpg", fileName: "a.jpg", sizeBytes: 1000, mimeType: "image/jpeg" });
  });

  it("dibatalkan pengguna tidak memanggil onChange", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null } as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("btn-gallery-ktp"));
    await act(async () => {});
    expect(onChange).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it("berkas lebih dari 5 MB ditolak", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset({ fileSize: 6 * 1024 * 1024 }) as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("btn-gallery-ktp"));
    await act(async () => {});
    expect(alert).toHaveBeenCalledWith("Berkas tidak dapat dipakai", expect.stringContaining("5 MB"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("format tidak didukung ditolak", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset({ fileName: "a.gif", mimeType: "image/gif" }) as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("btn-gallery-ktp"));
    await act(async () => {});
    expect(alert).toHaveBeenCalledWith("Format berkas tidak didukung", expect.any(String));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("mime kosong disimpulkan dari ekstensi nama file", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset({ fileName: "scan.PNG", mimeType: null }) as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("btn-gallery-ktp"));
    await act(async () => {});
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ mimeType: "image/png" }));
  });

  it("Pilih PDF memakai document picker", async () => {
    docPicker.getDocumentAsync.mockResolvedValue({ canceled: false, assets: [{ uri: "file://d.pdf", name: "d.pdf", size: 2000, mimeType: "application/pdf" }] } as never);
    const onChange = jest.fn();
    await render(<PhotoCard {...base} onChange={onChange} />);
    await fireEvent.press(screen.getByText("Pilih PDF"));
    await act(async () => {});
    expect(onChange).toHaveBeenCalledWith({ uri: "file://d.pdf", fileName: "d.pdf", sizeBytes: 2000, mimeType: "application/pdf" });
  });

  it("picker melempar error menampilkan alert gagal", async () => {
    picker.launchImageLibraryAsync.mockRejectedValue(new Error("Rusak"));
    await render(<PhotoCard {...base} />);
    await fireEvent.press(screen.getByTestId("btn-gallery-ktp"));
    await act(async () => {});
    expect(alert).toHaveBeenCalledWith("Gagal memilih foto", "Rusak");
  });
});
