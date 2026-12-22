/**
 * Design tokens taken from the "wondr merchant prototipe" artifact.
 * Keep every color / radius / font here so screens never hard-code values.
 */

export const colors = {
  // brand
  teal: "#3DD5D0",
  tealDark: "#0F7F7A",
  tealDeep: "#0F6E6A",
  tealSoft: "#E9F7F6",
  ink: "#12302D",
  lime: "#D7E84A",
  limeInk: "#2B3300",
  orange: "#E2600F",
  link: "#B4500A",
  dark: "#1F2D2B",

  // neutrals
  white: "#FFFFFF",
  text: "#12302D",
  muted: "#4E605E",
  subtle: "#6B7C7A",
  placeholder: "#A3B1AF",
  border: "#CFDCDA",
  /** 3:1 against white: control outlines that must stay visible (WCAG 1.4.11). */
  borderStrong: "#7F9592",
  borderSoft: "#DCE5E4",
  /** unselected chart bars; the selected bar uses tealDeep */
  chartSoft: "#8FD3CF",
  /** secondary text on `dark` */
  statOnDark: "#D5E0DE",
  divider: "#EDF2F1",
  surface: "#F1F6F5",
  surfaceAlt: "#F6F9F8",

  // states
  disabledBg: "#E6ECEB",
  disabledText: "#8A9A98",
  success: "#0C7A52",
  successBg: "#E2F4EB",
  danger: "#9E2A20",
  dangerBorder: "#C6574A",
  dangerBg: "#FBE9E7",
  warning: "#8A5A00",
  warningBg: "#FFF2D6",
  /** text on warningBg */
  warningInk: "#6B4600",
  info: "#0F6E6A",
  infoBg: "#DDF6F5",
  promoBg: "#FFF6EE",
  promoBorder: "#F7D9C0",
  // storefront scene on the application status screen
  sceneTeal: "#22B5B0",
  sceneLime: "#BCCB32",
  sceneGray: "#C3D0CE",
  sceneGlass: "#2A8A85",
  overlay: "rgba(18,48,45,0.45)",
} as const;

export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;

export const radius = {
  sm: 10,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const spacing = (n: number) => n * 4;

export const shadow = {
  floating: {
    shadowColor: "#12302D",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
