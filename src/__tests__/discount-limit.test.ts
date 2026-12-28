import { exceedsDiscountLimit } from "@/lib/discount";
import { wibDay } from "@/lib/format";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { auth } from "@/services/auth";
import { cashiers } from "@/services/cashiers";
import { orders, type Discount } from "@/services/orders";
import { pos } from "@/services/pos";
import { reports } from "@/services/reports";

/** Batas diskon per kasir dan laporannya pada mock POS. */
beforeAll(async () => { await pos.activate(); });
afterEach(() => { setMockActor(MOCK_OWNER); });

async function cashierWithProduct(name: string) {
  const product = await pos.createProduct({ categoryId: "cat-kopi", name, sellPrice: 10_000, unit: "gelas", initialStock: 0, unlimitedStock: true });
  const { cashier, initialPassword } = await cashiers.create("Diskon", "o1");
  const signIn = () => auth.cashierLogin({ outletCode: "k7q2-01", username: cashier.username, password: initialPassword });
  const sell = (discount?: Discount) => orders.checkoutCash({ items: [{ productId: product.id, quantity: 1 }], discount, cashReceived: 10_000 });
  return { cashier, signIn, sell };
}

it("diskon rupiah dibulatkan ke bawah terhadap batas persen", () => {
  expect(exceedsDiscountLimit(9_999, { type: "NOMINAL", value: 1_999 }, 20)).toBe(false);
  expect(exceedsDiscountLimit(9_999, { type: "NOMINAL", value: 2_000 }, 20)).toBe(true);
  expect(exceedsDiscountLimit(9_999, { type: "PERCENT", value: 1 }, 0)).toBe(true);
  expect(exceedsDiscountLimit(9_999, undefined, 0)).toBe(false);
});

it("kasir tanpa batas khusus boleh memberi diskon sampai 100%, tidak lebih", async () => {
  const { signIn, sell } = await cashierWithProduct("Uji diskon penuh");
  await signIn();
  await expect(sell({ type: "NOMINAL", value: 10_001 })).rejects.toMatchObject({ status: 422 });
  expect(await sell({ type: "PERCENT", value: 100 })).toMatchObject({ netTotal: 0 });
});

it("menolak diskon di atas batas, mengikuti batas baru dari pemilik, dan mencatatnya di laporan", async () => {
  const { cashier, signIn, sell } = await cashierWithProduct("Uji batas diskon");
  await cashiers.setDiscountLimit(cashier.id, 20);
  await signIn();
  await expect(sell({ type: "PERCENT", value: 100 })).rejects.toMatchObject({ status: 422, details: [expect.objectContaining({ code: "DISCOUNT_LIMIT_EXCEEDED" })] });
  await expect(sell({ type: "NOMINAL", value: 2_001 })).rejects.toMatchObject({ status: 422 });
  await expect(cashiers.setDiscountLimit(cashier.id, 100)).rejects.toMatchObject({ status: 403 });
  await sell({ type: "PERCENT", value: 20 });
  await sell();

  setMockActor(MOCK_OWNER);
  await expect(cashiers.setDiscountLimit(cashier.id, 101)).rejects.toMatchObject({ status: 422 });
  expect(await cashiers.setDiscountLimit(cashier.id, 50)).toMatchObject({ maxDiscountPercent: 50 });
  expect((await signIn()).user.maxDiscountPercent).toBe(50);
  await sell({ type: "PERCENT", value: 50 });

  setMockActor(MOCK_OWNER);
  const today = wibDay(new Date());
  const row = (await reports.cashiers(today, today, "o1")).find((entry) => entry.cashierId === cashier.id);
  expect(row).toMatchObject({ transactionCount: 3, discountCount: 2, discountTotal: 7_000 });
});
