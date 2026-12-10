import type { HomeService } from "@/services/home";
import { buildPayments, OUTLETS, UNREAD_NOTIFICATIONS } from "./fixtures";

export const mockHome: HomeService = {
  load: async (now) => ({
    payments: buildPayments(now.getTime()),
    outlets: OUTLETS,
    unread: UNREAD_NOTIFICATIONS,
    posActive: false,
  }),
};
