import { Badge } from "@/components/ui";
import type { Product } from "@/services/pos";

/** Stock label used in product lists and grids (PRD-06). */
export function StockBadge({ product }: { product: Pick<Product, "unlimitedStock" | "stockCurrent" | "minStockThreshold"> }) {
  if (product.unlimitedStock) return <Badge label="Tanpa stok" />;
  const stock = product.stockCurrent ?? 0;
  if (stock <= 0) return <Badge label="Habis" tone="err" />;
  const low = product.minStockThreshold != null && stock <= product.minStockThreshold;
  return <Badge label={`Stok ${stock}`} tone={low ? "warn" : "mut"} />;
}
