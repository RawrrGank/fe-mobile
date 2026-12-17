import { mockPos } from "@/mocks/pos";
import { withMerchantWrite, withSession } from "@/store/session-store";
import type { OutletRef, Photo } from "@/types";
import { data, http, useMock } from "./http";
import { appendUploadFile, MAX_PRODUCT_IMAGE_BYTES, productImageMime } from "./upload";

export { MAX_PRODUCT_IMAGE_BYTES };

export type Page<T> = { data: T[]; meta: { page: number; perPage: number; total: number; totalPages: number } };

export type Category = { id: string; name: string; productCount?: number; createdAt?: string };
export type ProductImage = { id: string; url: string; position?: number };
export type Product = {
  id: string;
  categoryId: string;
  name: string;
  sku?: string | null;
  sellPrice: number;
  costPrice?: number | null;
  unit?: string;
  description?: string | null;
  images?: ProductImage[];
  active: boolean;
  stockCurrent?: number;
  unlimitedStock: boolean;
  minStockThreshold?: number | null;
  createdAt?: string;
  updatedAt?: string;
};
export type ProductInput = {
  categoryId: string;
  name: string;
  sku?: string;
  sellPrice: number;
  costPrice?: number;
  unit: string;
  description?: string;
  unlimitedStock?: boolean;
  initialStock?: number;
  minStockThreshold?: number;
};
export type StockMoveType = "IN" | "SALE" | "ADJUSTMENT" | "RELEASE" | "REFUND";
export type StockMove = {
  id: string;
  type: StockMoveType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  actor?: string;
  note?: string | null;
  orderId?: string | null;
  // TODO(BE): skema StockHistoryItem belum menjamin outlet. Tautan order menyediakan atribusi.
  outlet?: OutletRef | null;
  createdAt: string;
};
export type LowStock = { productId: string; name: string; stockCurrent: number; minStockThreshold?: number };
export type ProductQuery = { search?: string; categoryId?: string; active?: boolean; page: number; size?: number };
/** IN adds stock. ADJUSTMENT applies a signed correction and needs a note. */
export type StockChange = { type: "IN" | "ADJUSTMENT"; quantity: number; note?: string };

export const PRODUCT_PAGE_SIZE = 20;
export const MAX_PRODUCT_IMAGES = 3;

export const stockMoveLabel: Record<StockMoveType, string> = {
  IN: "Stok masuk",
  SALE: "Terjual",
  ADJUSTMENT: "Koreksi",
  RELEASE: "Reservasi dilepas",
  REFUND: "Refund",
};

export type PosService = {
  status: () => Promise<{ posActive?: boolean }>;
  activate: () => Promise<{ posActive?: boolean }>;
  deactivate: () => Promise<{ posActive?: boolean }>;
  categories: () => Promise<Category[]>;
  createCategory: (name: string) => Promise<Category>;
  renameCategory: (id: string, name: string) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  products: (query: ProductQuery) => Promise<Page<Product>>;
  product: (id: string) => Promise<Product>;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductInput) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  setProductStatus: (id: string, active: boolean) => Promise<Product>;
  uploadImage: (id: string, photo: Photo) => Promise<ProductImage>;
  deleteImage: (id: string, imageId: string) => Promise<void>;
  changeStock: (id: string, change: StockChange) => Promise<Product>;
  stockHistory: (id: string, page: number) => Promise<Page<StockMove>>;
  lowStock: () => Promise<LowStock[]>;
};

const productPath = (id: string) => `/pos/products/${encodeURIComponent(id)}`;

async function photoForm(photo: Photo) {
  productImageMime(photo);
  const form = new FormData();
  await appendUploadFile(form, photo);
  return form;
}

const real: PosService = {
  status: () => withSession((token) => data("/pos/status", { token })),
  activate: () => withMerchantWrite((token) => data("/pos/activate", { method: "POST", token })),
  deactivate: () => withMerchantWrite((token) => data("/pos/deactivate", { method: "POST", token })),
  categories: () => withSession((token) => data("/pos/categories", { token })),
  createCategory: (name) => withMerchantWrite((token) => data("/pos/categories", { method: "POST", body: { name }, token })),
  renameCategory: (id, name) =>
    withMerchantWrite((token) => data(`/pos/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: { name }, token })),
  deleteCategory: (id) =>
    withMerchantWrite((token) => http(`/pos/categories/${encodeURIComponent(id)}`, { method: "DELETE", token })),
  products: ({ search, categoryId, active, page, size = PRODUCT_PAGE_SIZE }) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (search?.trim()) query.set("search", search.trim());
    if (categoryId) query.set("categoryId", categoryId);
    if (active !== undefined) query.set("active", String(active));
    return withSession((token) => http(`/pos/products?${query}`, { token }));
  },
  product: (id) => withSession((token) => data(productPath(id), { token })),
  createProduct: (input) => withMerchantWrite((token) => data("/pos/products", { method: "POST", body: input, token })),
  updateProduct: (id, input) => withMerchantWrite((token) => data(productPath(id), { method: "PATCH", body: input, token })),
  deleteProduct: (id) => withMerchantWrite((token) => http(productPath(id), { method: "DELETE", token })),
  setProductStatus: (id, active) =>
    withMerchantWrite((token) => data(`${productPath(id)}/status`, { method: "PATCH", body: { active }, token })),
  uploadImage: async (id, photo) => {
    const form = await photoForm(photo);
    return withMerchantWrite((token) => data(`${productPath(id)}/images`, { method: "POST", form, token }));
  },
  deleteImage: (id, imageId) =>
    withMerchantWrite((token) => http(`${productPath(id)}/images/${encodeURIComponent(imageId)}`, { method: "DELETE", token })),
  // TODO(BE): konfirmasi bahwa quantity ADJUSTMENT adalah selisih bertanda, bukan stok akhir.
  changeStock: (id, change) => withMerchantWrite((token) => data(`${productPath(id)}/stock`, { method: "POST", body: change, token })),
  stockHistory: (id, page) =>
    withSession((token) => http(`${productPath(id)}/stock/history?page=${page}&size=${PRODUCT_PAGE_SIZE}`, { token })),
  lowStock: () => withSession((token) => data("/pos/stock/low", { token })),
};

export const pos = useMock ? mockPos : real;
