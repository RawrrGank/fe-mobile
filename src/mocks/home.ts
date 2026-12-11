import type { HomeService } from "@/services/home";
import { OUTLETS } from "./fixtures";
import { mockUnreadCount } from "./notifications";
import { mockHomePayments } from "./payments";
import { mockPosActive } from "./pos";

export const mockHome: HomeService = {
  load: async () => ({
    payments: mockHomePayments(),
    outlets: OUTLETS,
    unread: mockUnreadCount(),
    posActive: mockPosActive(),
  }),
};
