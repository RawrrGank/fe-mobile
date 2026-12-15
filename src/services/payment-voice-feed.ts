import { wibDay } from "@/lib/format";
import { orders } from "./orders";
import { payments } from "./payments";

// QRIS dynamic payments can complete up to 15 minutes after the QR is created.
export const VOICE_PAYMENT_LOOKBACK_MS = 20 * 60_000;

async function loadPage(cashier: boolean, date: string, page: number) {
  if (cashier) {
    const result = await orders.list({ page, dateFrom: date, dateTo: date, status: "PAID", method: "QRIS" });
    return {
      totalPages: result.meta.totalPages,
      items: result.data.map((order) => ({
        id: order.id,
        amount: order.netTotal,
        createdAt: Date.parse(order.createdAt),
        confirmMethod: false,
        eligible: order.method === "QRIS" && order.status === "PAID",
      })),
    };
  }
  const result = await payments.list({ page, date });
  return {
    totalPages: result.meta.totalPages,
    items: result.data.map((payment) => ({
      id: payment.id,
      amount: payment.amount,
      createdAt: Date.parse(payment.createdAt),
      confirmMethod: !payment.method && payment.source === "POS",
      eligible: payment.status === "SUCCESS" && payment.method !== "CASH",
    })),
  };
}

export async function recentVoicePayments(cashier: boolean, now = Date.now()) {
  const since = now - VOICE_PAYMENT_LOOKBACK_MS;
  const days = new Set([wibDay(new Date(since)), wibDay(new Date(now))]);
  const recent = new Map<string, { id: string; amount: number; createdAt: number; confirmMethod: boolean }>();

  for (const date of days) {
    for (let page = 1; ; page += 1) {
      const { items, totalPages } = await loadPage(cashier, date, page);
      const inWindow = items.filter((item) => item.createdAt >= since);
      for (const item of inWindow) {
        if (item.eligible && Number.isSafeInteger(item.amount) && item.amount > 0) recent.set(item.id, item);
      }
      // History lists load newest first. Continue when the recent window spans multiple pages.
      if (!inWindow.length || page >= totalPages) break;
    }
  }

  return [...recent.values()].sort((left, right) => left.createdAt - right.createdAt);
}

export async function confirmVoicePayment(id: string) {
  const payment = await payments.detail(id);
  return payment.status === "SUCCESS" && payment.method === "QRIS";
}
