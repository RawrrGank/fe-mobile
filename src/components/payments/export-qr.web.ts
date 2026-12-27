import type Svg from "react-native-svg";

import { colors } from "@/theme";

import { POSTER_PNG_WIDTH, type QrPoster } from "./qr-poster";

async function renderPng({ width, height, header, divider, qr, graphic, lines }: QrPoster) {
  // Canvas tidak menunggu font sendiri.
  await Promise.all(lines.map((item) => document.fonts.load(`${item.size}px ${item.font}`)));
  const scale = POSTER_PNG_WIDTH / width;
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_PNG_WIDTH;
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  const rect = (y: number, rectHeight: number, color: string) => {
    context.fillStyle = color;
    context.fillRect(0, y, width, rectHeight);
  };
  rect(0, height, colors.white);
  rect(0, header, colors.teal);
  rect(divider, 1, colors.borderSoft);
  context.textAlign = "center";
  for (const item of lines) {
    context.font = `${item.size}px ${item.font}`;
    context.fillStyle = item.color;
    context.fillText(item.text, width / 2, item.y);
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
