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
  "LOW_STOCK",
  "SETTLEMENT_SUCCESS",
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

/**
 * Where a notification opens (NOTIF-02/04).
 * TODO(BE): format `link` belum didefinisikan kontrak; saat ini dibaca `/payments/{id}` dan `/pos/products/{id}`.
 */
export function notificationTarget(item: Pick<AppNotification, "type" | "link">): Href {
  const id = (prefix: string) => item.link?.match(new RegExp(`^${prefix}/([A-Za-z0-9_-]+)$`))?.[1];
  switch (item.type) {
    case "PAYMENT_RECEIVED": {
      const payment = id("/payments");
      return payment ? { pathname: "/transactions/[id]", params: { id: payment } } : "/transactions";
    }
    case "SETTLEMENT_SUCCESS":
      return { pathname: "/settlements", params: { scope: "all" } };
    case "OUTLET_CHANGED": {
      useOutletStore.getState().invalidate();
      const outlet = id("/outlets");
      return outlet ? { pathname: "/outlets/[id]", params: { id: outlet } } : "/outlets";
    }
    case "LOW_STOCK": {
      const product = id("/pos/products");
      return product ? { pathname: "/pos/products/[id]", params: { id: product } } : "/pos/products";
    }
    default:
      return { pathname: "/onboarding/status", params: { source: "notification" } };
  }
}
