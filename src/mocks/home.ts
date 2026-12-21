import type { HomeService } from "@/services/home";
import { mockUnreadCount } from "./notifications";
import { mockHomePayments } from "./payments";
import { mockPosActive } from "./pos";

export const mockHome: HomeService = {
  load: async (outletId) => ({
    payments: mockHomePayments().filter((item) => item.status === "SUCCESS" && (!outletId || item.outletId === outletId)).slice(0, 5),
    unread: mockUnreadCount(),
    posActive: mockPosActive(),
  }),
};
