import type Svg from "react-native-svg";

import { POSTER_PNG_WIDTH, type QrPoster } from "./qr-poster";

async function renderPng({ width, height, shapes, qr, graphic, lines }: QrPoster) {
  // Canvas tidak menunggu font sendiri.
  await Promise.all(lines.map((item) => document.fonts.load(`${item.size}px ${item.font}`)));
  const scale = POSTER_PNG_WIDTH / width;
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_PNG_WIDTH;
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
  context.translate(qr.x, qr.y);
  context.scale(qr.scale, qr.scale);
  context.fillStyle = "black";
  context.fill(new Path2D(graphic.path));
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gambar QRIS gagal dibuat. Silakan coba lagi.");
  return blob;
}

export async function exportQr(poster: QrPoster, _svg: Svg, download: boolean) {
  const file = new File([await renderPng(poster)], "qris-statis.png", { type: "image/png" });
  if (!download && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  if (!download) throw new Error("Browser ini belum mendukung berbagi file. Gunakan Unduh QRIS.");
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportQrPdf(bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "qris-statis.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
