import { fireEvent, render, screen } from "@testing-library/react-native";

import { BundleComponentsForm } from "@/components/pos/bundle-components-form";

jest.mock("@/hooks/use-api-query", () => ({
  useApiQuery: () => ({
    value: [
      { id: "a", name: "Air Mineral", sellPrice: 5000, costPrice: 2500, active: true },
      { id: "b", name: "Coca-Cola", sellPrice: 7000, costPrice: 4000, active: true },
    ],
  }),
}));

jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

const onChange = jest.fn();
const show = async (value: { productId: string; quantity: number }[], sellPrice = 0) => {
  await render(<BundleComponentsForm outletId="o" value={value} initial={[]} sellPrice={sellPrice}
    errors={{}} disabled={false} onChange={onChange} />);
};
const both = [{ productId: "a", quantity: 1 }, { productId: "b", quantity: 1 }];

beforeEach(() => onChange.mockClear());

it("produk yang diketuk di daftar langsung masuk paket", async () => {
  await show([]);
  expect(screen.getByText(/Pilih minimal 2 produk/)).toBeTruthy();
  await fireEvent.press(screen.getByText("+ Tambah produk ke paket"));
  await fireEvent.press(screen.getByText(/Coca-Cola · Rp/));
  expect(onChange).toHaveBeenCalledWith([{ productId: "b", quantity: 1 }]);
});

it("meminta 1 produk lagi saat baru ada satu", async () => {
  await show([both[0]], 4000);
  expect(screen.getByText("Tambah 1 produk lagi.")).toBeTruthy();
  expect(screen.queryByText(/Pembeli hemat|belum lebih murah/)).toBeNull();
});

it("menampilkan hemat bila paket lebih murah", async () => {
  await show(both, 10000);
  expect(screen.getByText(/Pembeli hemat Rp\s?2\.000/)).toBeTruthy();
});

it("memperingatkan bila paket tidak lebih murah", async () => {
  await show(both, 12000);
  expect(screen.getByText(/belum lebih murah/)).toBeTruthy();
});
