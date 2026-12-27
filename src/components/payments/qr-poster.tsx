import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path, Text as SvgText } from "react-native-svg";

import { colors, fonts } from "@/theme";

import type { QrGraphic } from "./qr-code";
import { LOGO_MERCHANT, LOGO_UNDERLINE, LOGO_VIEWBOX_WIDTH, LOGO_WORDMARK } from "./qr-poster-logo";

/** Lebar PNG hasil unduh/bagikan, cukup tajam untuk dicetak. */
export const POSTER_PNG_WIDTH = 1588;
// Ukuran A4 pada 96 dpi, sama dengan PDF siap cetak dari backend.
const WIDTH = 794;
const HEIGHT = 1123;
const MARGIN = 56;
const QR_SIZE = 440;
const STEPS = [
  ["Buka aplikasi bank", "atau e-wallet"],
  ["Scan kode QR", "di atas"],
  ["Cek nama, isi", "nominal, lalu bayar"],
];

type PosterInfo = { merchantName: string; outletName?: string; nmid: string };

/** Nama outlet hanya ditampilkan bila berbeda dari nama merchant. */
export function distinctOutletName({ merchantName, outletName }: PosterInfo) {
  return outletName && outletName.trim().toLowerCase() !== merchantName.trim().toLowerCase() ? outletName : undefined;
}

/** Teks SVG/canvas tidak membungkus baris, jadi nama panjang dikecilkan. */
const fit = (text: string, max: number) => Math.min(max, Math.floor((WIDTH - MARGIN * 2) / (text.length * 0.68)));

type Shape = {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dash?: number[];
  transform?: { x: number; y: number; scale: number };
};

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const rounded = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const circle = (cx: number, cy: number, r: number) => rounded(cx - r, cy - r, r * 2, r * 2, r);

/** Tata letak poster QRIS, dipakai bersama oleh SVG (native) dan canvas (web). */
export function buildQrPoster(graphic: QrGraphic, info: PosterInfo) {
  const outlet = distinctOutletName(info);
  // Path QR membawa zona hening 4 modul; di poster bantalan putih kartu sudah mengisinya.
  const qrScale = QR_SIZE / (graphic.size - 8);
  const column = (WIDTH - MARGIN * 2 - 48) / 3;
  const centers = STEPS.map((_, i) => MARGIN + column / 2 + i * (column + 24));
  const logo = { x: WIDTH - MARGIN - 200, y: 55, scale: 200 / LOGO_VIEWBOX_WIDTH };
  const line = (
    text: string, x: number, y: number, size: number, font: string,
    color: string = colors.ink, anchor: "start" | "middle" | "end" = "middle",
  ) => ({ text, x, y, size, font, color, anchor });

  const shapes: Shape[] = [
    { d: rect(0, 0, WIDTH, HEIGHT), fill: colors.white },
    { d: rect(0, 0, WIDTH, 368), fill: colors.tealDeep },
    { d: circle(0, 300, 130), fill: colors.posterShade },
    { d: circle(798, 256, 118), stroke: colors.posterShade, strokeWidth: 36 },
    // Menutup dekorasi yang keluar dari header.
    { d: rect(0, 368, WIDTH, HEIGHT - 368), fill: colors.white },
    { d: LOGO_UNDERLINE, fill: colors.teal, transform: logo },
    { d: LOGO_WORDMARK, fill: colors.white, transform: logo },
    { d: rounded(605, 84.5, 329.5, 100.3, 22), fill: colors.lime, transform: logo },
    { d: LOGO_MERCHANT, fill: colors.subtle, transform: logo },
    { d: rounded(144, 296, 506, 506, 40), fill: colors.white, stroke: colors.borderSoft },
    { d: rect(MARGIN, 834, WIDTH - MARGIN * 2, 1), fill: colors.border },
    { d: `M${centers[0]} 942H${centers[2]}`, stroke: colors.posterDash, strokeWidth: 2, dash: [6, 5] },
    ...centers.flatMap((x) => [
      { d: circle(x, 942, 28), fill: colors.white },
      { d: circle(x, 942, 20), fill: colors.tealDeep },
    ]),
    { d: rect(0, 1057, WIDTH, HEIGHT - 1057), fill: colors.ink },
  ];

  return {
    graphic,
    width: WIDTH,
    height: HEIGHT,
    shapes,
    qr: { x: (WIDTH - QR_SIZE) / 2 - 4 * qrScale, y: 329 - 4 * qrScale, scale: qrScale },
    lines: [
      line("QRIS", MARGIN, 94, 52, fonts.extrabold, colors.white, "start"),
      line("QR Code Standar Pembayaran Nasional", MARGIN, 122, 16, fonts.semibold, colors.white, "start"),
      line(info.merchantName, WIDTH / 2, 206, fit(info.merchantName, 64), fonts.extrabold, colors.white),
      line(`${outlet ? `${outlet}  ·  ` : ""}NMID: ${info.nmid}`, WIDTH / 2, 245, 16, fonts.medium, colors.tealSoft),
      line("Cara bayar", WIDTH / 2, 890, 22, fonts.extrabold),
      ...STEPS.flatMap(([first, second], i) => [
        line(String(i + 1), centers[i], 948, 18, fonts.extrabold, colors.white),
        line(first, centers[i], 991, 16, fonts.semibold),
        line(second, centers[i], 1015, 16, fonts.semibold),
      ]),
      line("SATU QRIS UNTUK SEMUA", MARGIN, 1096, 16, fonts.extrabold, colors.teal, "start"),
      line("Cek penyelenggara: www.aspi-qris.id", WIDTH - MARGIN, 1096, 16, fonts.semibold, colors.white, "end"),
    ],
  };
}

export type QrPoster = ReturnType<typeof buildQrPoster>;

/** Poster di luar layar yang difoto menjadi PNG. */
export function QrPosterCapture({ poster, ref }: { poster: QrPoster; ref: Ref<Svg> }) {
  const { width, height, shapes, qr, graphic, lines } = poster;
  return (
    <View style={styles.hidden} pointerEvents="none" collapsable={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg ref={ref} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {shapes.map(({ d, fill, stroke, strokeWidth, dash, transform }, index) => (
          <G key={index} transform={transform && `translate(${transform.x} ${transform.y}) scale(${transform.scale})`}>
            <Path d={d} fill={fill ?? "none"} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
          </G>
        ))}
        <G transform={`translate(${qr.x} ${qr.y}) scale(${qr.scale})`}>
          <Path d={graphic.path} fill="black" />
        </G>
        {lines.map((item) => (
          <SvgText key={`${item.x}-${item.y}`} x={item.x} y={item.y} textAnchor={item.anchor} fontFamily={item.font}
            fontSize={item.size} fill={item.color}>
            {item.text}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: "absolute", width: 0, height: 0, overflow: "hidden", opacity: 0 },
});
