import { create } from "zustand";

export type BannerTone = "success" | "warning" | "info";

export type InAppBannerInput = {
  title: string;
  /** Optional second line, e.g. "QRIS Dinamis · 14:32 WIB". */
  message?: string;
  tone?: BannerTone;
  /** Makes the whole card tappable; the banner closes first. */
  onPress?: () => void;
  /** Auto-dismiss delay in ms. Defaults to 5 seconds. */
  duration?: number;
  /** "payment": lime card with the amount as a large title (Part 7B). */
  variant?: "default" | "payment";
  /** Small line above the title, used by the payment variant. */
  eyebrow?: string;
  /** Extra line under the message, e.g. "dan 2 pembayaran lain". */
  extra?: string;
};

export type InAppBanner = InAppBannerInput & { id: number };

/** One banner at a time: a new one replaces the current one. Not persisted. */
export const useInAppBanner = create<{ current?: InAppBanner }>(() => ({}));

let nextId = 0;

export function showBanner(input: InAppBannerInput) {
  nextId += 1;
  useInAppBanner.setState({ current: { ...input, id: nextId } });
  return nextId;
}

export function hideBanner(id?: number) {
  const { current } = useInAppBanner.getState();
  if (current && (id === undefined || current.id === id)) useInAppBanner.setState({ current: undefined });
}
