/**
 * Design tokens taken from the "wondr merchant mobile" design file.
 * Keep every color / radius / font here so screens never hard-code values.
 */

export const colors = {
  // brand
  teal: "#3FD8D5",
  tealDark: "#3AA8A0",
  /** active category tab and its underline */
  army: "#0F6E6A",
  /** background of the icon box on shortcut cards */
  iconBg: "#F0FCFC",
  tealDeep: "#0F6E6A",
  tealSoft: "#DCF8F7",
  ink: "#12302D",
  lime: "#E0EE59",
  limeInk: "#2B3300",
  orange: "#FF8500",
  /** Teks tautan. `orange` tidak cukup kontras untuk teks, pakai hanya untuk hiasan. */
  link: "#B4500A",
  dark: "#1F2D2B",

  // poster QRIS siap cetak (selaras dengan PDF)
  posterShade: "#17766F",
  posterDash: "#7FB5B1",

  // neutrals
  white: "#FFFFFF",
  text: "#12302D",
  muted: "#4D6461",
  subtle: "#6B7C7A",
  placeholder: "#5F706D",
  /** batang pembanding di grafik, bukan untuk teks */
  chartPrevious: "#94A2A0",
  border: "#CDD4D3",
  /** 3:1 against white: control outlines that must stay visible (WCAG 1.4.11). */
  borderStrong: "#7F9592",
  borderSoft: "#E5E8E8",
  divider: "#ECEEEE",
  surface: "#F1F3F2",
  surfaceAlt: "#F6F9F8",

  /** outline of pill controls (outlet chip, filter dropdown) */
  chipBorder: "#DBE0DF",
  /** selected row inside a filter dropdown */
  menuSelected: "rgba(63,216,213,0.5)",

  // states
  successBorder: "#A9DCC3",
  dangerBorderSoft: "#E3BDB7",
  disabledBg: "#E7EAEA",
  disabledText: "#94A2A0",
  success: "#0C7A52",
  successBg: "#E2F4EB",
  danger: "#9E2A20",
  dangerBorder: "#C6574A",
  dangerBg: "#FBE9E7",
  warning: "#8A5A00",
  warningBg: "#FFF2D6",
  info: "#12302D",
  infoBg: "#DCF8F7",
  promoBg: "#FFF6EE",
  promoBorder: "#F7D9C0",
  // storefront scene on the application status screen
  sceneTeal: "#22B5B0",
  sceneLime: "#BCCB32",
  sceneGray: "#C3D0CE",
  sceneGlass: "#2A8A85",
  overlay: "rgba(18,48,45,0.45)",
  // QR scanner: camera backdrop, dim area around the frame, and controls on top of the preview
  cameraBg: "#232A29",
  scrim: "rgba(10,28,26,0.62)",
  scrimStrong: "rgba(10,28,26,0.8)",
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
  menu: {
    shadowColor: "#12302D",
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  },
  snackbar: {
    shadowColor: "#12302D",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  floating: {
    shadowColor: "#12302D",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
