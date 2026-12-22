import { SvgXml } from "react-native-svg";

import { colors } from "@/theme";

/**
 * Ilustrasi datar untuk layar detail (transaksi, settlement, outlet, struk POS).
 * Palet mengikuti ilustrasi toko di aplikasi: tosca, lime, abu, ink.
 */

const FONT = "Plus Jakarta Sans,sans-serif";

/** Isi grup SVG warung 116×104 (kanopi, jendela, pintu, papan). */
function storeShapes() {
  const awning = Array.from({ length: 5 }, (_, i) => {
    const x0 = 8 + i * 20;
    const xt = 16 + i * 16.8;
    const fill = i % 2 === 0 ? "#22B5B0" : "#D7E84A";
    return `<polygon points="${x0},40 ${x0 + 20},40 ${xt + 16.8},16 ${xt},16" fill="${fill}"/><circle cx="${x0 + 10}" cy="40" r="10" fill="${fill}"/>`;
  }).join("");
  return `<ellipse cx="58" cy="98" rx="50" ry="5" fill="#12302D" opacity=".10"/>
<rect x="14" y="40" width="88" height="56" rx="4" fill="#fff"/>
<rect x="22" y="54" width="44" height="32" rx="3" fill="#2A8A85"/><path d="M30 86L46 56" stroke="#fff" stroke-width="5" opacity=".28"/>
<rect x="74" y="54" width="21" height="42" rx="3" fill="#BCCB32"/><circle cx="90" cy="76" r="1.8" fill="#12302D"/>${awning}
<rect x="38" y="4" width="40" height="13" rx="3" fill="#12302D"/><text x="58" y="13.5" text-anchor="middle" font-size="7" font-weight="700" fill="#fff" font-family="${FONT}">WARUNG</text>`;
}

const coin = (cx: number, cy: number, r: number) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#D7E84A"/><text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#2B3300" font-family="${FONT}">Rp</text>`;

/** Warung kecil dengan koin "Rp" (header Detail Transaksi). */
export function StoreCoinIllustration({ width = 116 }: { width?: number }) {
  const xml = `<svg viewBox="0 0 116 104" xmlns="http://www.w3.org/2000/svg">${storeShapes()}${coin(100, 12, 11)}</svg>`;
  return <SvgXml xml={xml} width={width} height={(width * 104) / 116} />;
}

/** Warung kecil tanpa koin (header struk). */
export function StoreIllustration({ width = 60 }: { width?: number }) {
  const xml = `<svg viewBox="0 0 116 104" xmlns="http://www.w3.org/2000/svg">${storeShapes()}</svg>`;
  return <SvgXml xml={xml} width={width} height={(width * 104) / 116} />;
}

/** Warung → koin → bank, dipakai di band Detail Settlement. */
export function SettlementFlowIllustration({ width = 358, failed = false }: { width?: number; failed?: boolean }) {
  const bank = `<polygon points="258,46 296,24 334,46" fill="#fff"/><rect x="262" y="49" width="68" height="6" fill="#fff"/>
<rect x="268" y="58" width="8" height="18" fill="#fff"/><rect x="284" y="58" width="8" height="18" fill="#fff"/><rect x="300" y="58" width="8" height="18" fill="#fff"/><rect x="316" y="58" width="8" height="18" fill="#fff"/>
<rect x="256" y="77" width="80" height="8" rx="2" fill="#fff"/><circle cx="296" cy="39" r="4.5" fill="#0F7F7A"/><ellipse cx="296" cy="88" rx="46" ry="4" fill="#12302D" opacity=".10"/>`;
  const flow = failed
    ? `<path d="M104 54Q150 20 190 46" stroke="#12302D" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round" fill="none"/><path d="M178 40l12 7-13 6" stroke="#12302D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    : `<path d="M104 54Q180 -6 250 50" stroke="#12302D" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round" fill="none"/><path d="M240 40L251 51L237 54" stroke="#12302D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="179" cy="24" r="14" fill="#D7E84A" stroke="#12302D" stroke-width="2"/><text x="179" y="28" text-anchor="middle" font-size="11" font-weight="800" fill="#2B3300" font-family="${FONT}">Rp</text>`;
  const xml = `<svg viewBox="0 0 358 98" xmlns="http://www.w3.org/2000/svg"><circle cx="330" cy="10" r="56" fill="#fff" opacity=".16"/><circle cx="14" cy="92" r="44" fill="#fff" opacity=".14"/><g transform="translate(22,14) scale(.68)">${storeShapes()}</g>${flow}${bank}</svg>`;
  return <SvgXml xml={xml} width={width} height={(width * 98) / 358} />;
}

/** Kode QR dekoratif (bukan QR sungguhan) untuk kartu kode referensi. */
export function QrMiniIllustration({ size = 66 }: { size?: number }) {
  const n = 13;
  const c = size / n;
  let seed = 7;
  const finder = (ox: number, oy: number) =>
    `<rect x="${ox * c}" y="${oy * c}" width="${5 * c}" height="${5 * c}" fill="#12302D"/><rect x="${(ox + 1) * c}" y="${(oy + 1) * c}" width="${3 * c}" height="${3 * c}" fill="#fff"/><rect x="${(ox + 2) * c}" y="${(oy + 2) * c}" width="${c}" height="${c}" fill="#12302D"/>`;
  let cells = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if ((x < 6 && y < 6) || (x >= n - 6 && y < 6) || (x < 6 && y >= n - 6)) continue;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (((seed >> 16) & 1) === 0) cells += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="#12302D"/>`;
    }
  }
  const xml = `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${finder(0, 0)}${finder(n - 5, 0)}${finder(0, n - 5)}${cells}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

/** Barcode dekoratif nomor struk. */
export function BarcodeIllustration({ width = 210, height = 38 }: { width?: number; height?: number }) {
  let seed = 11;
  let x = 0;
  let bars = "";
  while (x < width) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const bw = 1 + ((seed >> 16) % 3);
    const gap = 1 + ((seed >> 20) % 3);
    bars += `<rect x="${x}" y="0" width="${bw}" height="${height}" fill="#12302D"/>`;
    x += bw + gap;
  }
  return <SvgXml xml={`<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${bars}</svg>`} width={width} height={height} />;
}

/** Tepi bergerigi kertas struk; `top` = gerigi di sisi atas. */
export function ZigzagEdge({ top, color = colors.white, height = 8 }: { top?: boolean; color?: string; height?: number }) {
  const w = 358;
  const n = 30;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const y = top ? (i % 2 === 0 ? 0 : height) : (i % 2 === 0 ? height : 0);
    pts.push(`${((i * w) / n).toFixed(1)},${y}`);
  }
  pts.push(`${w},${top ? height : 0}`, `0,${top ? height : 0}`);
  const xml = `<svg viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><polygon points="${pts.join(" ")}" fill="${color}"/></svg>`;
  return <SvgXml xml={xml} width="100%" height={height} preserveAspectRatio="none" />;
}

/** Peta mini bergaya (bukan peta sungguhan) dengan pin lokasi. */
export function MapMiniIllustration({ height = 120 }: { height?: number }) {
  const xml = `<svg viewBox="0 0 326 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="326" height="120" fill="#E9F2F0"/>
<path d="M0 84H326M0 38H326M92 0V120M214 0V120M150 0L190 120" stroke="#fff" stroke-width="8" fill="none"/><path d="M0 62H326M60 0V120" stroke="#fff" stroke-width="3" fill="none"/>
<rect x="228" y="48" width="70" height="26" rx="4" fill="#D6E6E3"/><rect x="104" y="92" width="60" height="20" rx="4" fill="#D6E6E3"/>
<g transform="translate(163,52)"><path d="M0 34s16-14 16-26a16 16 0 10-32 0c0 12 16 26 16 26z" fill="#0F6E6A" transform="translate(0,-34)"/><circle cx="0" cy="-26" r="6" fill="#fff"/></g></svg>`;
  return <SvgXml xml={xml} width="100%" height={height} preserveAspectRatio="xMidYMid slice" />;
}

export type ProductKind = "cup" | "fries" | "bottle" | "donut" | "carton" | "box";

const PRODUCT: Record<ProductKind, string> = {
  cup: `<path d="M11 15h16v10a6 6 0 01-6 6h-4a6 6 0 01-6-6z" fill="#fff" stroke="#12302D" stroke-width="2" stroke-linejoin="round"/><path d="M27 18h2.5a3 3 0 010 6H27" stroke="#12302D" stroke-width="2" fill="none"/><path d="M15 15v6h8v-6z" fill="#8B5E3C" opacity=".85"/>`,
  fries: `<path d="M13 8v13M17.5 6v15M22 7v14M26.5 9v12" stroke="#E8B800" stroke-width="3.2" stroke-linecap="round"/><path d="M10 21h20l-2.5 15h-15z" fill="#E2600F" stroke="#12302D" stroke-width="2" stroke-linejoin="round"/>`,
  bottle: `<path d="M17 5h6v4l3.5 5v19a2 2 0 01-2 2h-9a2 2 0 01-2-2V14L17 9z" fill="#3DD5D0" stroke="#12302D" stroke-width="2" stroke-linejoin="round"/><rect x="14" y="20" width="12" height="8" fill="#fff"/><rect x="17" y="3" width="6" height="3" rx="1" fill="#12302D"/>`,
  donut: `<circle cx="20" cy="20" r="12.5" fill="#F4B6C6" stroke="#12302D" stroke-width="2"/><circle cx="20" cy="20" r="4.2" fill="#fff" stroke="#12302D" stroke-width="2"/><path d="M12 15l2 1M26 13l-1 2M27 24l-2-1M15 27l1-2M22 11l-.5 2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  carton: `<path d="M12 14h16v21H12zM12 14l3-7h10l3 7" fill="#fff" stroke="#12302D" stroke-width="2" stroke-linejoin="round"/><rect x="12" y="20" width="16" height="9" fill="#8B5E3C"/><path d="M17 24h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  box: `<path d="M8 14l12-6 12 6v16l-12 6-12-6z" fill="#fff" stroke="#12302D" stroke-width="2" stroke-linejoin="round"/><path d="M8 14l12 6 12-6M20 20v16" stroke="#12302D" stroke-width="2" fill="none"/>`,
};

/** Ikon produk kecil; jenis dipilih dari nama produk (lihat `productKind`). */
export function ProductThumb({ kind, size = 44 }: { kind: ProductKind; size?: number }) {
  const xml = `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${PRODUCT[kind]}</svg>`;
  return <SvgXml xml={xml} width={size - 4} height={size - 4} />;
}

/** Tebak ikon dari nama produk; tidak ada yang cocok → kardus. */
export function productKind(name: string): ProductKind {
  const n = name.toLowerCase();
  if (/kopi|coffee|macchiato|cappuccino|latte|espresso|teh|tea|mocha/.test(n)) return "cup";
  if (/kentang|fries|goreng/.test(n)) return "fries";
  if (/pocari|air|botol|mineral|sweat|jus|soda|cola/.test(n)) return "bottle";
  if (/donat|donut|kue|roti|cake/.test(n)) return "donut";
  if (/susu|milk|uht/.test(n)) return "carton";
  return "box";
}
