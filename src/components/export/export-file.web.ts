import type Svg from "react-native-svg";

import type { Drawing } from "./drawing";
import type { ExportOptions, PngOptions } from "./export-file";

export const savesToFolder = true;

async function renderPng({ width, height, shapes, lines }: Drawing, pixelWidth: number) {
  // Canvas tidak menunggu font sendiri.
  await Promise.all(lines.map((item) => document.fonts.load(`${item.size}px ${item.font}`)));
  const scale = pixelWidth / width;
  const canvas = document.createElement("canvas");
  canvas.width = pixelWidth;
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  for (const shape of shapes) {
    context.save();
    if (shape.transform) {
      context.translate(shape.transform.x, shape.transform.y);
      context.scale(shape.transform.scale, shape.transform.scale);
    }
    const path = new Path2D(shape.d);
    if (shape.fill) {
      context.fillStyle = shape.fill;
      context.fill(path);
    }
    if (shape.stroke) {
      context.strokeStyle = shape.stroke;
      context.lineWidth = shape.strokeWidth ?? 1;
      context.setLineDash(shape.dash ?? []);
      context.stroke(path);
    }
    context.restore();
  }
  for (const item of lines) {
    context.textAlign = item.anchor === "middle" ? "center" : item.anchor;
    context.font = `${item.size}px ${item.font}`;
    context.fillStyle = item.color;
    context.fillText(item.text, item.x, item.y);
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gambar gagal dibuat. Silakan coba lagi.");
  return blob;
}

function save(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportPng(drawing: Drawing, _svg: Svg, { name, download, pixelWidth }: PngOptions) {
  const file = new File([await renderPng(drawing, pixelWidth)], `${name}.png`, { type: "image/png" });
  if (download) save(file);
  else if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
  else throw new Error("Browser ini belum mendukung berbagi file. Simpan gambarnya sebagai gantinya.");
  return true;
}

export async function exportPdfBytes(bytes: Uint8Array, { name }: ExportOptions) {
  save(new File([new Uint8Array(bytes)], `${name}.pdf`, { type: "application/pdf" }));
  return true;
}

/** expo-print di web mencetak seluruh halaman aplikasi, jadi HTML dicetak dari iframe; pengguna memilih "Simpan sebagai PDF". */
export async function exportHtmlPdf(html: string, _page: { width: number; height: number }, { name }: ExportOptions) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
  const view = frame.contentWindow!;
  view.document.title = name;
  view.onafterprint = () => frame.remove();
  view.print();
  return true;
}
