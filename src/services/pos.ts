import { mockPos } from "@/mocks/pos";
import { withMerchantWrite, withSession } from "@/store/session-store";
import type { OutletRef, OutletStatus, Photo } from "@/types";
import { data, http, useMock } from "./http";
import { appendUploadFile, MAX_PRODUCT_IMAGE_BYTES, productImageMime } from "./upload";

export { MAX_PRODUCT_IMAGE_BYTES };

export type Page<T> = { data: T[]; meta: { page: number; perPage: number; total: number; totalPages: number } };

export type Category = { id: string; name: string; outletId?: string | null; productCount?: number; createdAt?: string };
export type ProductImage = { id: string; url: string; position?: number };
export type ProductType = "SINGLE" | "BUNDLE";
export const productTypeLabel: Record<ProductType, string> = { SINGLE: "Satuan", BUNDLE: "Paket" };
export const bundlesEnabled = useMock || process.env.EXPO_PUBLIC_POS_BUNDLES_ENABLED === "true";
export type BundleComponentInput = { productId: string; quantity: number };
export type BundleComponent = BundleComponentInput & {
  name: string;
  sku?: string | null;
  unit?: string | null;
  sellPrice: number;
  costPrice: number | null;
  active: boolean;
  unlimitedStock: boolean;
  stockCurrent: number;
};
export type ProductOutletStock = {
  outlet: OutletRef & { status?: OutletStatus };
  stockCurrent: number;
  low: boolean;
};
export type Product = {
  id: string;
  categoryId: string;
  name: string;
  productType?: ProductType;
  components?: BundleComponent[] | null;
  sku?: string | null;
  sellPrice: number;
  costPrice?: number | null;
  unit?: string;
  description?: string | null;
  images?: ProductImage[];
  active: boolean;
  stockCurrent?: number;
  outletId?: string | null;
  stockOutletId?: string | null;
  stockTotal?: number;
  outletStocks?: ProductOutletStock[];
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
  outletId?: string;
  outletIds?: string[];
  productType?: ProductType;
  components?: BundleComponentInput[];
  minStockThreshold?: number;
};
type ProductUpdate = Omit<ProductInput, "initialStock" | "outletId" | "outletIds" | "productType">;
export type CatalogCopyResult = { targetOutletId: string; categoriesCopied: number; productsCopied: number; bundlesCopied?: number; bundlesSkipped?: number };
export type StockMoveType = "IN" | "SALE" | "ADJUSTMENT" | "RELEASE" | "REFUND";
export type StockMove = {
  id: string;
  type: StockMoveType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  /** ID pengguna atau "SYSTEM"; untuk ditampilkan pakai `actorName`. */
  actor?: string;
  actorName?: string | null;
  note?: string | null;
  orderId?: string | null;
  outlet?: OutletRef | null;
  createdAt: string;
};
export type LowStock = { productId: string; name: string; stockCurrent: number; minStockThreshold?: number; outlet?: OutletRef };
export type ProductQuery = { search?: string; categoryId?: string; active?: boolean; outletId?: string; productType?: ProductType; page: number; size?: number };
/** IN adds stock. ADJUSTMENT applies a signed correction and needs a note. */
export type StockChange = { type: "IN" | "ADJUSTMENT"; quantity: number; note?: string };

export const PRODUCT_PAGE_SIZE = 20;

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
  categories: (outletId?: string) => Promise<Category[]>;
  createCategory: (name: string, outletId?: string) => Promise<Category>;
  renameCategory: (id: string, name: string) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  copyCatalog: (sourceOutletId: string, targetOutletId: string) => Promise<CatalogCopyResult>;
  products: (query: ProductQuery) => Promise<Page<Product>>;
  product: (id: string, outletId?: string) => Promise<Product>;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductUpdate) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  setProductStatus: (id: string, active: boolean) => Promise<Product>;
  uploadImage: (id: string, photo: Photo) => Promise<ProductImage>;
  deleteImage: (id: string, imageId: string) => Promise<void>;
  changeStock: (id: string, change: StockChange) => Promise<Product>;
  stockHistory: (id: string, page: number, outletId?: string) => Promise<Page<StockMove>>;
  lowStock: (outletId?: string) => Promise<LowStock[]>;
};

const productPath = (id: string) => `/pos/products/${encodeURIComponent(id)}`;

function outletPath(path: string, outletId?: string) {
  return outletId ? `${path}${path.includes("?") ? "&" : "?"}outletId=${encodeURIComponent(outletId)}` : path;
}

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
  categories: (outletId) => withSession((token) => data(outletPath("/pos/categories", outletId), { token })),
  createCategory: (name, outletId) => withMerchantWrite((token) => data("/pos/categories", { method: "POST", body: { name, outletId }, token })),
  renameCategory: (id, name) =>
    withMerchantWrite((token) => data(`/pos/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: { name }, token })),
  deleteCategory: (id) =>
    withMerchantWrite((token) => http(`/pos/categories/${encodeURIComponent(id)}`, { method: "DELETE", token })),
  copyCatalog: (sourceOutletId, targetOutletId) => withMerchantWrite((token) =>
    data("/pos/catalog/copy", { method: "POST", body: { sourceOutletId, targetOutletId }, token })),
  products: ({ search, categoryId, active, outletId, productType, page, size = PRODUCT_PAGE_SIZE }) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (search?.trim()) query.set("search", search.trim());
    if (categoryId) query.set("categoryId", categoryId);
    if (active !== undefined) query.set("active", String(active));
    if (productType) query.set("productType", productType);
    return withSession((token) => http(outletPath(`/pos/products?${query}`, outletId), { token }));
  },
  product: (id, outletId) => withSession((token) => data(outletPath(productPath(id), outletId), { token })),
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
  changeStock: (id, change) => withMerchantWrite((token) => data(`${productPath(id)}/stock`, { method: "POST", body: change, token })),
  stockHistory: (id, page, outletId) =>
    withSession((token) => http(outletPath(`${productPath(id)}/stock/history?page=${page}&size=${PRODUCT_PAGE_SIZE}`, outletId), { token })),
  lowStock: (outletId) => withSession((token) => data(outletPath("/pos/stock/low", outletId), { token })),
};

export const pos = useMock ? mockPos : real;
