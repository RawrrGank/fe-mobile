import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path, Rect, Text as SvgText } from "react-native-svg";

import { colors, fonts } from "@/theme";

import type { QrGraphic } from "./qr-code";

/** Lebar PNG hasil unduh/bagikan, cukup tajam untuk dicetak. */
export const POSTER_PNG_WIDTH = 1080;
const WIDTH = 360;
const QR_SIZE = 280;

type PosterInfo = { merchantName: string; outletName?: string; nmid: string };

/** Nama outlet hanya ditampilkan bila berbeda dari nama merchant. */
export function distinctOutletName({ merchantName, outletName }: PosterInfo) {
  return outletName && outletName.trim().toLowerCase() !== merchantName.trim().toLowerCase() ? outletName : undefined;
}

/** Teks SVG/canvas tidak membungkus baris, jadi nama panjang dikecilkan. */
const fit = (text: string, max: number) => Math.min(max, Math.floor((WIDTH - 32) / (text.length * 0.65)));

/** Tata letak kartu QRIS, dipakai bersama oleh SVG (native) dan canvas (web). */
export function buildQrPoster(graphic: QrGraphic, info: PosterInfo) {
  const outlet = distinctOutletName(info);
  const header = outlet ? 100 : 80;
  const qrTop = header + 12;
  const divider = qrTop + QR_SIZE + 40;
  const line = (text: string, y: number, size: number, font: string, color: string = colors.ink) => ({ text, y, size, font, color });

  return {
    graphic,
    width: WIDTH,
    height: divider + 44,
    header,
    divider,
    qr: { x: (WIDTH - QR_SIZE) / 2, y: qrTop, scale: QR_SIZE / graphic.size },
    lines: [
      line(info.merchantName, 40, fit(info.merchantName, 22), fonts.extrabold),
      ...(outlet ? [line(outlet, 63, fit(outlet, 14), fonts.medium)] : []),
      line(`NMID ${info.nmid}`, header - 18, 12, fonts.medium),
      line("Scan untuk bayar", qrTop + QR_SIZE + 18, 16, fonts.bold),
      line("Pelanggan isi nominal setelah memindai QR", divider + 27, 13, fonts.medium, colors.muted),
    ],
  };
}

export type QrPoster = ReturnType<typeof buildQrPoster>;

/** Kartu di luar layar yang difoto menjadi PNG. */
export function QrPosterCapture({ poster, ref }: { poster: QrPoster; ref: Ref<Svg> }) {
  const { width, height, header, divider, qr, graphic, lines } = poster;
  return (
    <View style={styles.hidden} pointerEvents="none" collapsable={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg ref={ref} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect width={width} height={height} fill={colors.white} />
        <Rect width={width} height={header} fill={colors.teal} />
        <G transform={`translate(${qr.x} ${qr.y}) scale(${qr.scale})`}>
          <Path d={graphic.path} fill="black" />
        </G>
        <Rect y={divider} width={width} height={1} fill={colors.borderSoft} />
        {lines.map((item) => (
          <SvgText key={item.y} x={width / 2} y={item.y} textAnchor="middle" fontFamily={item.font} fontSize={item.size} fill={item.color}>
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
