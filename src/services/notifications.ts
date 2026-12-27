import type { Href } from "expo-router";

import { mockNotifications } from "@/mocks/notifications";
import { useOutletStore } from "@/store/outlet-store";
import { withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

export const notificationTypes = [
  "APPLICATION_SUBMITTED",
  "APPLICATION_IN_REVIEW",
  "APPLICATION_NEED_REVISION",
  "APPLICATION_APPROVED",
  "APPLICATION_REJECTED",
  "PAYMENT_RECEIVED",
  "PAYMENT_NEEDS_REVIEW",
  "LOW_STOCK",
  "SETTLEMENT_SUCCESS",
  "SETTLEMENT_FAILED",
  "OUTLET_CHANGED",
] as const;

export type NotificationType = typeof notificationTypes[number];
export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body?: string;
  read: boolean;
  link?: string | null;
  paymentId?: string | null;
  createdAt: string;
};

export type NotificationService = {
  list: (query: { page: number; unreadOnly?: boolean }) => Promise<Page<AppNotification>>;
  read: (id: string) => Promise<AppNotification>;
  readAll: () => Promise<{ updated?: number }>;
};

export const NOTIFICATION_PAGE_SIZE = 20;

const real: NotificationService = {
  list: ({ page, unreadOnly }) => {
    const query = new URLSearchParams({ page: String(page), size: String(NOTIFICATION_PAGE_SIZE) });
    if (unreadOnly) query.set("unreadOnly", "true");
    return withSession((token) => http(`/notifications?${query}`, { token }));
  },
  read: (id) => withSession((token) => data(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH", token })),
  readAll: () => withSession((token) => data("/notifications/read-all", { method: "POST", token })),
};

export const notifications = useMock ? mockNotifications : real;

function validPaymentId(value: unknown): string | undefined {
  return typeof value === "string" && /^[A-Za-z0-9_-]+$/.test(value) ? value : undefined;
}

function paymentIdFromLink(link: AppNotification["link"]): string | undefined {
  if (typeof link !== "string" || !link.trim()) return;

  try {
    // With the app scheme, the first segment may be written as the URL host.
    const url = new URL(link.trim().replace(/^wondrmerchant:\/\/(?=[^/])/i, "wondrmerchant:///"), "https://notification.invalid");
    if (!["https:", "http:", "wondrmerchant:"].includes(url.protocol)) return;

    const route = url.pathname.match(/\/(?:payments|transactions|mutasi)(?:\/([^/]+))?\/?$/);
    if (!route) return;

    const segment = route[1] ? decodeURIComponent(route[1]) : undefined;
    if (segment && segment !== "detail") return validPaymentId(segment);
    return validPaymentId(url.searchParams.get("paymentId")) ?? validPaymentId(url.searchParams.get("id"));
  } catch {
    return undefined;
  }
}

/** Maps notification links to their corresponding app screens. */
export function notificationTarget(item: Pick<AppNotification, "type" | "link" | "paymentId">): Href | null {
  const id = (prefix: string) => item.link?.match(new RegExp(`^${prefix}/([A-Za-z0-9_-]+)/?$`))?.[1];
  switch (item.type) {
    case "PAYMENT_RECEIVED":
    case "PAYMENT_NEEDS_REVIEW": {
      const payment = validPaymentId(item.paymentId) ?? paymentIdFromLink(item.link);
      return payment ? { pathname: "/transactions/[id]", params: { id: payment } } : null;
    }
    case "SETTLEMENT_SUCCESS":
    case "SETTLEMENT_FAILED": {
      const settlement = id("/settlements");
      return settlement ? { pathname: "/settlements/[id]", params: { id: settlement } } : null;
    }
    case "OUTLET_CHANGED": {
      useOutletStore.getState().invalidate();
      const outlet = id("/outlets");
      return outlet ? { pathname: "/outlets/[id]", params: { id: outlet } } : "/outlets";
    }
    case "LOW_STOCK": {
      const [path, query] = item.link?.split("?", 2) ?? [];
      const product = path?.match(/^\/pos\/products\/([A-Za-z0-9_-]+)\/?$/)?.[1];
      const outletId = new URLSearchParams(query).get("outletId");
      return product ? {
        pathname: "/pos/products/[id]",
        params: { id: product, outletId: outletId && /^[A-Za-z0-9_-]+$/.test(outletId) ? outletId : undefined },
      } : "/pos/products";
    }
    case "APPLICATION_SUBMITTED":
    case "APPLICATION_IN_REVIEW":
    case "APPLICATION_NEED_REVISION":
    case "APPLICATION_APPROVED":
    case "APPLICATION_REJECTED":
      return { pathname: "/onboarding/status", params: { source: "notification" } };
    // Tipe baru dari backend yang belum dikenal versi aplikasi ini.
    default:
      return null;
  }
}
