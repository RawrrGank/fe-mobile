import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from "react-native-svg";

import { fonts } from "@/theme";

/** Flat character scenes for the welcome slides (canvas Part 9, Arah A). Drawn on a 300 × 232 grid. */
export const RATIO = 232 / 300;

export function QrisScene({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * RATIO} viewBox="0 0 300 232" accessibilityRole="image" accessibilityLabel="Pemilik toko tersenyum memegang ponsel berisi QRIS dengan nominal Rp50.000">
      <Ellipse cx="150" cy="226" rx="120" ry="10" fill="#0F7F7A" opacity={.25} />
      <Path d="M76 232 Q76 130 116 114 Q156 130 156 232 Z" fill="#0F7F7A" opacity={.35} transform="translate(7 3)" />
      <Path d="M74 232 Q74 128 112 112 Q150 128 150 232 Z" fill="#0F7F7A" />
      <Path d="M90 142 L134 142 L140 232 L84 232 Z" fill="#D7E84A" />
      <Path d="M98 142 L104 120 M126 142 L120 120" stroke="#D7E84A" strokeWidth="4" strokeLinecap="round" />
      <Rect x="100" y="176" width="24" height="16" rx="4" fill="#FFFFFF" />
      <Rect x="105" y="98" width="14" height="16" rx="5" fill="#E9B48C" />
      <Ellipse cx="141" cy="70" rx="11" ry="19" fill="#12302D" transform="rotate(-25 141 70)" />
      <Circle cx="112" cy="78" r="25" fill="#E9B48C" />
      <Path d="M87 78 Q86 50 113 50 Q139 50 138 74 Q127 62 109 64 Q95 66 89 84 Z" fill="#12302D" />
      <Circle cx="105" cy="82" r="2.4" fill="#12302D" /><Circle cx="121" cy="82" r="2.4" fill="#12302D" />
      <Path d="M105 91 Q113 99 121 91" stroke="#12302D" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Path d="M82 136 Q52 150 58 116" stroke="#0F7F7A" strokeWidth="16" fill="none" strokeLinecap="round" />
      <Circle cx="58" cy="110" r="9" fill="#E9B48C" /><Rect x="54" y="94" width="7" height="12" rx="3.5" fill="#E9B48C" />
      <Path d="M142 134 Q170 162 184 124" stroke="#0F7F7A" strokeWidth="16" fill="none" strokeLinecap="round" />
      <G transform="rotate(8 206 100)">
      <Rect x="172" y="40" width="70" height="120" rx="12" fill="#12302D" />
      <Rect x="177" y="46" width="60" height="108" rx="8" fill="#FFFFFF" />
      <SvgText x="207" y="62" textAnchor="middle" fontSize="8" fontFamily={fonts.extrabold} fill="#12302D">QRIS</SvgText>
      <Rect x="187" y="70" width="40" height="40" fill="#FFFFFF" stroke="#12302D" strokeWidth="2" />
      <Rect x="190" y="73" width="11" height="11" fill="#12302D" /><Rect x="213" y="73" width="11" height="11" fill="#12302D" /><Rect x="190" y="96" width="11" height="11" fill="#12302D" />
      <Rect x="205" y="88" width="5" height="5" fill="#12302D" /><Rect x="213" y="96" width="5" height="5" fill="#12302D" /><Rect x="219" y="102" width="5" height="5" fill="#12302D" /><Rect x="205" y="102" width="5" height="5" fill="#12302D" />
      </G>
      <Circle cx="180" cy="118" r="9" fill="#E9B48C" />
      <Rect x="176" y="138" width="84" height="28" rx="9" fill="#0F7F7A" opacity={.35} transform="translate(3 3)" />
      <Rect x="176" y="138" width="84" height="28" rx="9" fill="#FFFFFF" />
      <SvgText x="218" y="157" textAnchor="middle" fontSize="13" fontFamily={fonts.extrabold} fill="#0F6E6A">Rp50.000</SvgText>
      <Path d="M256 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#D7E84A" /><Path d="M270 60 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFFFFF" />
    </Svg>
  );
}

export function StockScene({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * RATIO} viewBox="0 0 300 232" accessibilityRole="image" accessibilityLabel="Kasir di meja kasir dengan tablet; stok produk di rak berkurang otomatis">
      <Rect x="22" y="56" width="84" height="6" rx="3" fill="#0F7F7A" />
      <Rect x="28" y="30" width="22" height="26" rx="4" fill="#FFFFFF" /><Rect x="54" y="36" width="20" height="20" rx="4" fill="#D7E84A" /><Rect x="78" y="26" width="22" height="30" rx="4" fill="#0F6E6A" />
      <Rect x="22" y="108" width="84" height="6" rx="3" fill="#0F7F7A" />
      <Rect x="28" y="84" width="20" height="24" rx="4" fill="#D7E84A" /><Rect x="52" y="88" width="22" height="20" rx="4" fill="#FFFFFF" />
      <Path d="M150 178 Q150 124 190 112 Q230 124 230 178 Z" fill="#D7E84A" />
      <Path d="M178 114 L190 130 L202 114" stroke="#0F7F7A" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <Rect x="183" y="96" width="14" height="16" rx="5" fill="#B97A4F" />
      <Circle cx="190" cy="76" r="25" fill="#B97A4F" />
      <Path d="M165 74 Q163 48 190 48 Q217 48 215 72 Q210 60 196 62 Q182 56 168 82 Z" fill="#12302D" />
      <Circle cx="183" cy="80" r="2.4" fill="#12302D" /><Circle cx="199" cy="80" r="2.4" fill="#12302D" />
      <Path d="M181 90 Q191 97 201 90" stroke="#12302D" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Rect x="12" y="168" width="280" height="64" rx="6" fill="#FFFFFF" />
      <Rect x="12" y="168" width="280" height="8" rx="4" fill="#0F7F7A" />
      <Circle cx="168" cy="166" r="9" fill="#B97A4F" /><Circle cx="212" cy="166" r="9" fill="#B97A4F" />
      <Rect x="226" y="124" width="64" height="42" rx="6" fill="#12302D" />
      <Rect x="230" y="128" width="56" height="34" rx="4" fill="#FFFFFF" />
      <SvgText x="258" y="142" textAnchor="middle" fontSize="8" fontFamily={fonts.bold} fill="#4E605E">Order #0012</SvgText>
      <SvgText x="258" y="155" textAnchor="middle" fontSize="9" fontFamily={fonts.extrabold} fill="#0C7A52">Lunas ✓</SvgText>
      <Rect x="252" y="166" width="12" height="4" fill="#12302D" />
      <Rect x="22" y="124" width="104" height="38" rx="10" fill="#0F7F7A" opacity={.35} transform="translate(3 3)" />
      <Rect x="22" y="124" width="104" height="38" rx="10" fill="#FFFFFF" />
      <SvgText x="32" y="139" fontSize="9" fill="#4E605E" fontFamily={fonts.regular}>Kopi Susu Aren</SvgText>
      <SvgText x="32" y="154" fontSize="11" fontFamily={fonts.extrabold} fill="#12302D">Stok 12 → 11</SvgText>
      <Path d="M114 136 v12 m-4 -4 l4 4 4 -4" stroke="#0C7A52" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x="120" y="194" width="140" height="26" rx="8" fill="#D7E84A" />
      <SvgText x="190" y="211" textAnchor="middle" fontSize="11" fontFamily={fonts.extrabold} fill="#12302D">Stok berkurang otomatis</SvgText>
    </Svg>
  );
}

export function OutletScene({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * RATIO} viewBox="0 0 300 232" accessibilityRole="image" accessibilityLabel="Pemilik usaha berhijab memantau tiga outlet dari ponselnya">
      <Path d="M66 106 Q100 150 132 180 M150 66 L150 128 M234 106 Q200 150 168 180" stroke="#12302D" strokeWidth="2" strokeDasharray="5 5" fill="none" />
      <G>
      <Rect x="34" y="34" width="64" height="50" rx="4" fill="#FFFFFF" />
      <Rect x="30" y="26" width="72" height="16" rx="4" fill="#D7E84A" /><Rect x="42" y="26" width="12" height="16" fill="#0F7F7A" /><Rect x="66" y="26" width="12" height="16" fill="#0F7F7A" /><Rect x="90" y="26" width="12" height="16" fill="#0F7F7A" />
      <Rect x="58" y="56" width="16" height="28" fill="#0F6E6A" />
      <SvgText x="66" y="98" textAnchor="middle" fontSize="9" fontFamily={fonts.extrabold} fill="#12302D">Kemang</SvgText>
      </G>
      <G>
      <Rect x="118" y="16" width="64" height="50" rx="4" fill="#FFFFFF" />
      <Rect x="114" y="8" width="72" height="16" rx="4" fill="#D7E84A" /><Rect x="126" y="8" width="12" height="16" fill="#0F7F7A" /><Rect x="150" y="8" width="12" height="16" fill="#0F7F7A" /><Rect x="174" y="8" width="12" height="16" fill="#0F7F7A" />
      <Rect x="142" y="38" width="16" height="28" fill="#0F6E6A" />
      </G>
      <G>
      <Rect x="202" y="34" width="64" height="50" rx="4" fill="#FFFFFF" />
      <Rect x="198" y="26" width="72" height="16" rx="4" fill="#D7E84A" /><Rect x="210" y="26" width="12" height="16" fill="#0F7F7A" /><Rect x="234" y="26" width="12" height="16" fill="#0F7F7A" /><Rect x="258" y="26" width="12" height="16" fill="#0F7F7A" />
      <Rect x="226" y="56" width="16" height="28" fill="#0F6E6A" />
      <SvgText x="234" y="98" textAnchor="middle" fontSize="9" fontFamily={fonts.extrabold} fill="#12302D">BSD</SvgText>
      </G>
      <Path d="M108 232 Q108 186 150 176 Q192 186 192 232 Z" fill="#0F7F7A" opacity={.35} transform="translate(6 2)" />
      <Path d="M108 232 Q108 186 150 176 Q192 186 192 232 Z" fill="#FFFFFF" />
      <Path d="M124 168 Q122 128 150 126 Q178 128 176 168 Q172 190 150 192 Q128 190 124 168 Z" fill="#0F6E6A" />
      <Circle cx="150" cy="156" r="17" fill="#E9B48C" />
      <Circle cx="144" cy="156" r="2.2" fill="#12302D" /><Circle cx="156" cy="156" r="2.2" fill="#12302D" />
      <Path d="M144 164 Q150 169 156 164" stroke="#12302D" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <Rect x="138" y="198" width="24" height="34" rx="5" fill="#12302D" />
      <Circle cx="136" cy="210" r="8" fill="#E9B48C" /><Circle cx="164" cy="210" r="8" fill="#E9B48C" />
      <Rect x="8" y="186" width="94" height="38" rx="10" fill="#D7E84A" />
      <SvgText x="55" y="202" textAnchor="middle" fontSize="10" fontFamily={fonts.extrabold} fill="#12302D">Dana cair</SvgText>
      <SvgText x="55" y="216" textAnchor="middle" fontSize="10" fontFamily={fonts.extrabold} fill="#12302D">otomatis</SvgText>
    </Svg>
  );
}

export function AnalyticsScene({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * RATIO} viewBox="0 0 300 232" accessibilityRole="image" accessibilityLabel="Pemilik usaha memegang ponsel di depan papan laporan dengan grafik naik dan notifikasi pembayaran">
      <Rect x="126" y="22" width="156" height="166" rx="14" fill="#0F7F7A" opacity={.35} transform="translate(5 4)" />
      <Rect x="126" y="22" width="156" height="166" rx="14" fill="#FFFFFF" />
      <SvgText x="142" y="44" fontSize="9" fill="#4E605E" fontFamily={fonts.regular}>Uang masuk · 7 hari</SvgText>
      <SvgText x="142" y="62" fontSize="14" fontFamily={fonts.extrabold} fill="#12302D">Rp4.860.000</SvgText>
      <Rect x="146" y="132" width="14" height="40" rx="3" fill="#3DD5D0" /><Rect x="166" y="118" width="14" height="54" rx="3" fill="#3DD5D0" /><Rect x="186" y="126" width="14" height="46" rx="3" fill="#3DD5D0" /><Rect x="206" y="104" width="14" height="68" rx="3" fill="#3DD5D0" /><Rect x="226" y="90" width="14" height="82" rx="3" fill="#0F7F7A" /><Rect x="246" y="98" width="14" height="74" rx="3" fill="#3DD5D0" />
      <Path d="M144 120 L172 108 L192 114 L212 94 L232 80 L256 86" stroke="#12302D" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M28 232 Q28 140 78 124 Q128 140 128 232 Z" fill="#12302D" />
      <Path d="M50 136 L118 214" stroke="#D7E84A" strokeWidth="14" strokeLinecap="round" />
      <Rect x="71" y="106" width="14" height="18" rx="5" fill="#B97A4F" />
      <Circle cx="78" cy="86" r="26" fill="#B97A4F" />
      <Path d="M52 84 Q50 56 78 56 Q106 56 104 82 Q100 66 88 70 Q78 60 66 68 Q56 70 54 90 Z" fill="#12302D" />
      <Circle cx="70" cy="88" r="2.4" fill="#12302D" /><Circle cx="86" cy="88" r="2.4" fill="#12302D" />
      <Path d="M68 96 Q78 92 88 96" stroke="#12302D" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M70 101 Q78 107 86 101" stroke="#12302D" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <Path d="M112 160 Q124 176 140 164" stroke="#12302D" strokeWidth="16" fill="none" strokeLinecap="round" />
      <Rect x="134" y="140" width="18" height="32" rx="4" fill="#0F6E6A" transform="rotate(-18 143 156)" />
      <Circle cx="142" cy="164" r="8" fill="#B97A4F" />
      <Path d="M262 6 a10 10 0 0 1 10 10 c0 9 4 11 4 11 h-28 s4 -2 4 -11 a10 10 0 0 1 10 -10z M258 30 a4 4 0 0 0 8 0" fill="#D7E84A" stroke="#12302D" strokeWidth="1.6" />
      <Rect x="160" y="196" width="122" height="28" rx="9" fill="#D7E84A" />
      <SvgText x="221" y="214" textAnchor="middle" fontSize="11" fontFamily={fonts.extrabold} fill="#12302D">Rp22.000 masuk</SvgText>
    </Svg>
  );
}
