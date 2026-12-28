import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProductForm from "@/app/(main)/pos/products/form";
import { outlets } from "@/services/outlets";
import { pos } from "@/services/pos";
import { useFormDraft } from "@/store/form-draft-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  usePreventRemove: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = () => render(
  <SafeAreaProvider initialMetrics={metrics}><ProductForm /></SafeAreaProvider>,
  { wrapper: createQueryWrapper().wrapper },
);

const pickCategory = async () => {
  await waitFor(() => expect(screen.getByLabelText("Kategori").props.accessibilityState?.disabled).toBeFalsy());
  await fireEvent.press(screen.getByLabelText("Kategori"));
  await fireEvent.press(screen.getByText("Kopi"));
};

beforeEach(() => {
  useFormDraft.getState().reset();
  jest.spyOn(outlets, "list").mockResolvedValue([{ id: "o1", name: "Kemang", status: "ACTIVE", isPrimary: true }] as never);
  jest.spyOn(pos, "categories").mockResolvedValue([{ id: "c1", name: "Kopi" }] as never);
});

it("isian tambah produk dipulihkan dari draf", async () => {
  const first = await open();
  await fireEvent.changeText(screen.getByLabelText("Nama produk"), "Kopi Susu");
  await first.unmount();
  await open();
  expect(screen.getByDisplayValue("Kopi Susu")).toBeTruthy();
});

it("draf dibuang setelah produk tersimpan agar tidak terbuat dua kali", async () => {
  jest.spyOn(pos, "createProduct").mockResolvedValue({ id: "p1", outletId: "o1" } as never);
  await open();
  await fireEvent.changeText(screen.getByLabelText("Nama produk"), "Kopi Susu");
  await fireEvent.changeText(screen.getByLabelText("Harga jual"), "15000");
  await pickCategory();
  await waitFor(() => expect(screen.getByTestId("btn-product-save").props.accessibilityState?.disabled).toBeFalsy());
  await fireEvent.press(screen.getByTestId("btn-product-save"));
  await waitFor(() => expect(pos.createProduct).toHaveBeenCalled());
  await waitFor(() => expect(useFormDraft.getState().product).toBeNull());
});

it("angka di kolom Satuan ditolak agar jumlah stok tidak tersimpan sebagai satuan", async () => {
  const create = jest.spyOn(pos, "createProduct").mockClear();
  await open();
  await fireEvent.changeText(screen.getByLabelText("Nama produk"), "Kopi Susu");
  await fireEvent.changeText(screen.getByLabelText("Harga jual"), "15000");
  await pickCategory();
  await fireEvent.changeText(screen.getByLabelText("Satuan"), "50");
  await waitFor(() => expect(screen.getByTestId("btn-product-save").props.accessibilityState?.disabled).toBeFalsy());
  await fireEvent.press(screen.getByTestId("btn-product-save"));
  expect(screen.getByText("Satuan berupa nama, mis. pcs atau gelas, bukan angka")).toBeTruthy();
  expect(create).not.toHaveBeenCalled();
});

it("petunjuk SKU otomatis tampil saat menambah produk (S7)", async () => {
  await open();
  expect(screen.getByText("Dibuat otomatis jika kosong")).toBeTruthy();
});

it("produk lama tanpa SKU tidak menjanjikan SKU otomatis saat diubah (S7)", async () => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: "p1", outletId: "o1" });
  const product = { id: "p1", outletId: "o1", name: "Kopi Lama", categoryId: "c1", sku: null, sellPrice: 10_000, unit: "pcs", active: true, unlimitedStock: false };
  jest.spyOn(pos, "product").mockResolvedValue(product as never);
  const update = jest.spyOn(pos, "updateProduct").mockResolvedValue(product as never);
  try {
    await open();
    expect(await screen.findByDisplayValue("Kopi Lama")).toBeTruthy();
    expect(screen.queryByText("Dibuat otomatis jika kosong")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("btn-product-save").props.accessibilityState?.disabled).toBeFalsy());
    await fireEvent.press(screen.getByTestId("btn-product-save"));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0][1].sku).toBeUndefined();
  } finally {
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
  }
});

it("kategori kosong saat dibuka dan wajib dipilih (S26); nama tidak dikoreksi otomatis (S25)", async () => {
  const create = jest.spyOn(pos, "createProduct").mockClear();
  await open();
  expect(screen.getByLabelText("Nama produk").props.autoCorrect).toBe(false);
  await fireEvent.changeText(screen.getByLabelText("Nama produk"), "Teh Mobile");
  await fireEvent.changeText(screen.getByLabelText("Harga jual"), "5000");
  await waitFor(() => expect(screen.getByLabelText("Kategori").props.accessibilityState?.disabled).toBeFalsy());
  await fireEvent.press(screen.getByTestId("btn-product-save"));
  expect(screen.getAllByText("Pilih kategori").length).toBeGreaterThan(0);
  expect(create).not.toHaveBeenCalled();
});
