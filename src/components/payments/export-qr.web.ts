import { qrSvg, type QrGraphic } from "./qr-code";

export async function exportQr(graphic: QrGraphic, download: boolean) {
  const file = new File([qrSvg(graphic)], "qris-statis.svg", { type: "image/svg+xml" });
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
