import { rect, type Drawing, type Shape, type TextLine } from "@/components/export/drawing";
import { rupiah } from "@/lib/format";
import { methodLabel, type Order } from "@/services/orders";
import { colors, fonts } from "@/theme";

import { componentLabels, isReceipt, STATUS_MARK, wib } from "./receipt";

const WIDTH = 360;
const MARGIN = 24;
const CONTENT = WIDTH - MARGIN * 2;
const MAX_PIXEL_HEIGHT = 8000;

/** Perkiraan lebar huruf Plus Jakarta Sans, sengaja sedikit lebih besar supaya teks tidak keluar dari kertas. */
const charWidth = (char: string) => (/[A-Z0-9@%&—]/.test(char) ? 0.7 : /[ .,:;'|!()iljtfr-]/.test(char) ? 0.4 : 0.62);
const textWidth = (text: string, size: number) => [...text].reduce((sum, char) => sum + charWidth(char) * size, 0);

/** SVG dan canvas tidak membungkus baris sendiri. Kata yang lebih panjang dari satu baris dipotong. */
export function wrapText(text: string, size: number, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) <= max) { line = next; continue; }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && textWidth(line + char, size) > max) { lines.push(line); line = ""; }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Struk sebagai gambar (POS-06). Isinya sama dengan `Receipt`, `receiptText`, dan `receiptHtml`. */
export function buildReceiptDrawing(order: Order, merchantName?: string): Drawing {
  const shapes: Shape[] = [];
  const lines: TextLine[] = [];
  let y = MARGIN;

  const put = (text: string, x: number, size: number, font: string, color: string, anchor: TextLine["anchor"]) =>
    lines.push({ text, x, y, size, font, color, anchor });
  const paragraph = (text: string | null | undefined, size: number, font: string, { color = colors.ink as string, center = false, indent = 0 } = {}) => {
    for (const part of text ? wrapText(text, size, CONTENT - indent) : []) {
      y += Math.round(size * 1.45);
      put(part, center ? WIDTH / 2 : MARGIN + indent, size, font, color, center ? "middle" : "start");
    }
  };
  /** Label di kiri dan nominal di kanan; label panjang turun ke baris berikutnya. */
  const row = (label: string, value: string, size: number, font: string) => {
    const parts = wrapText(label, size, CONTENT - textWidth(value, size) - 12);
    parts.forEach((part, index) => {
      y += Math.round(size * 1.45);
      put(part, MARGIN, size, font, colors.ink, "start");
      if (index === 0) put(value, WIDTH - MARGIN, size, font, colors.ink, "end");
    });
  };
  const divider = () => {
    y += 14;
    shapes.push({ d: `M${MARGIN} ${y}H${WIDTH - MARGIN}`, stroke: colors.borderStrong, strokeWidth: 1.5, dash: [5, 4] });
    y += 6;
  };

  const outletName = order.outlet?.name;
  paragraph(merchantName ?? outletName ?? "—", 19, fonts.extrabold, { center: true });
  if (merchantName && outletName !== merchantName) paragraph(outletName, 13, fonts.semibold, { center: true });
  paragraph(order.outletAddress, 11.5, fonts.medium, { center: true, color: colors.muted });
  const mark = STATUS_MARK[order.status];
  if (mark) {
    y += 6;
    paragraph(mark, 20, fonts.extrabold, { center: true, color: order.status === "REFUNDED" ? colors.tealDeep : colors.danger });
  }
  y += 8;
  paragraph(order.orderNumber, 13, fonts.bold, { center: true });
  paragraph(wib(order.completedAt ?? order.createdAt), 11.5, fonts.medium, { center: true, color: colors.muted });
  if (order.cashierName) paragraph(`Kasir ${order.cashierName}`, 11.5, fonts.medium, { center: true, color: colors.muted });
  divider();

  for (const item of order.items) {
    y += 4;
    row(item.name, rupiah(item.total), 13.5, fonts.bold);
    paragraph(`${item.quantity} × ${rupiah(item.sellPrice)}`, 11.5, fonts.medium, { color: colors.muted });
    for (const { label } of componentLabels(item)) paragraph(label, 11.5, fonts.medium, { color: colors.muted, indent: 10 });
    if (item.note) paragraph(`Catatan: ${item.note}`, 11.5, fonts.medium, { color: colors.muted });
  }
  divider();

  if (order.discount) {
    row("Subtotal", rupiah(order.grossTotal), 13, fonts.medium);
    row("Diskon", `−${rupiah(order.discount)}`, 13, fonts.medium);
  }
  row("Total", rupiah(order.netTotal), 17, fonts.extrabold);
  row("Metode", methodLabel[order.method], 13, fonts.medium);
  if (order.method === "CASH" && order.cashReceived != null) row("Tunai", rupiah(order.cashReceived), 13, fonts.medium);
  if (order.method === "CASH" && order.change != null) row("Kembalian", rupiah(order.change), 15, fonts.bold);
  if (order.status === "REFUNDED" && order.refundedAt) paragraph(`Direfund ${wib(order.refundedAt)}`, 12, fonts.medium);
  if (order.status === "REFUNDED" && order.refundReason) paragraph(`Alasan refund: ${order.refundReason}`, 12, fonts.medium);
  if (order.note) paragraph(`Catatan: ${order.note}`, 12, fonts.medium);
  if (isReceipt(order)) {
    divider();
    paragraph("Terima kasih sudah berbelanja", 12, fonts.semibold, { center: true, color: colors.muted });
  }

  const height = Math.ceil(y + MARGIN);
  return { width: WIDTH, height, shapes: [{ d: rect(0, 0, WIDTH, height), fill: colors.white }, ...shapes], lines };
}

/** Tiga kali ukuran layar supaya tajam, dikecilkan untuk struk sangat panjang agar memori ponsel cukup. */
export const receiptPixelWidth = ({ width, height }: Drawing) => Math.round(Math.min(width * 3, (MAX_PIXEL_HEIGHT * width) / height));

/** Halaman PDF seukuran struk. Tinggi dilebihkan karena HTML membungkus baris sedikit berbeda dari gambar. */
export const receiptPage = ({ width, height }: Drawing) => ({ width, height: Math.ceil(height * 1.1) + 40 });

/** Nomor transaksi aman dipakai sebagai nama file. */
export const receiptFileName = (order: Pick<Order, "orderNumber">) => `struk-${order.orderNumber.replace(/[^A-Za-z0-9-]+/g, "-")}`;
