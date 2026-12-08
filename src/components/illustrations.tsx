import { View } from "react-native";
import { SvgXml } from "react-native-svg";

/** Flat illustrations copied from the prototype (storefront + clock). */

const STORE = `<svg viewBox="0 0 300 170" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="280" height="150" rx="28" fill="#E3F7F6"/><circle cx="238" cy="54" r="26" fill="#fff"/><circle cx="238" cy="54" r="20" fill="none" stroke="#12302D" stroke-width="3"/><path d="M238 42v13l8 5" stroke="#E2600F" stroke-width="3.5" stroke-linecap="round" fill="none"/><rect x="70" y="66" width="128" height="80" fill="#fff"/><path d="M62 56h144l-8 20H70z" fill="#E2600F"/><path d="M86 56l-3 20M110 56l-2 20M134 56v20M158 56l2 20M182 56l3 20" stroke="#fff" stroke-width="8"/><rect x="88" y="38" width="92" height="18" rx="4" fill="#12302D"/><rect x="104" y="45" width="60" height="4" rx="2" fill="#D7E84A"/><rect x="84" y="90" width="38" height="56" fill="#3DD5D0"/><rect x="134" y="90" width="50" height="30" rx="3" fill="#BDEBE9"/><rect x="40" y="146" width="220" height="4" rx="2" fill="#12302D" opacity=".15"/></svg>`;

const QR_HERO = `<svg viewBox="0 0 300 170" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="280" height="150" rx="28" fill="#E3F7F6"/><rect x="104" y="26" width="92" height="132" rx="14" fill="#12302D"/><rect x="112" y="40" width="76" height="104" rx="6" fill="#fff"/><rect x="122" y="52" width="22" height="22" rx="3" fill="none" stroke="#12302D" stroke-width="4"/><rect x="156" y="52" width="22" height="22" rx="3" fill="none" stroke="#12302D" stroke-width="4"/><rect x="122" y="86" width="22" height="22" rx="3" fill="none" stroke="#12302D" stroke-width="4"/><path d="M156 86h8v8h-8zM170 96h8v12h-12v-6" fill="#12302D"/><rect x="122" y="118" width="56" height="16" rx="8" fill="#3DD5D0"/><circle cx="58" cy="60" r="22" fill="#D7E84A"/><path d="M48 60l7 7 13-14" stroke="#12302D" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="214" y="96" width="62" height="30" rx="15" fill="#E2600F"/><path d="M230 111h30" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;

export function StoreIllustration({ width = 300 }: { width?: number }) {
  return <SvgXml xml={STORE} width={width} height={(width * 170) / 300} />;
}

export function QrisIllustration({ width = 300 }: { width?: number }) {
  return <SvgXml xml={QR_HERO} width={width} height={(width * 170) / 300} />;
}

/** Example storefront photo from the prototype (`shopPic`). `good=false` = dark & blurry example. */
const shopXml = (good: boolean) =>
  `<svg viewBox="0 0 84 96" xmlns="http://www.w3.org/2000/svg"><rect width="84" height="96" fill="${good ? "#CFEFF0" : "#5B6B6A"}"/><rect x="10" y="34" width="64" height="50" fill="${good ? "#F7F3EA" : "#7D8786"}"/><path d="M8 26h68l-4 12H12z" fill="${good ? "#E2600F" : "#6E4A33"}"/><path d="M20 26l-2 12M32 26l-1 12M44 26v12M56 26l1 12M68 26l2 12" stroke="${good ? "#fff" : "#8C9594"}" stroke-width="5"/><rect x="18" y="14" width="48" height="11" rx="2" fill="#12302D"/><rect x="24" y="18" width="36" height="3" fill="${good ? "#D7E84A" : "#5E6640"}"/><rect x="18" y="48" width="20" height="36" fill="${good ? "#3DD5D0" : "#3F6664"}"/><rect x="46" y="48" width="20" height="16" fill="${good ? "#9FD9D6" : "#56706F"}"/></svg>`;

export function ShopPic({ good = true, width = 84, height = 96 }: { good?: boolean; width?: number; height?: number }) {
  return (
    <View style={{ width, height, borderRadius: 10, overflow: "hidden", opacity: good ? 1 : 0.85 }}>
      <SvgXml xml={shopXml(good)} width={width} height={height} preserveAspectRatio="xMidYMid slice" />
    </View>
  );
}
