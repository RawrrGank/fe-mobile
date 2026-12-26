import { pos } from "@/services/pos";

import { setPosActive } from "./pos-status-store";
import { useAuthStore } from "./session-store";

export { setPosActive, usePos } from "./pos-status-store";

export async function refreshPosStatus() {
  const user = useAuthStore.getState().user;
  const status = await pos.status();
  if (useAuthStore.getState().user === user) setPosActive(!!status.posActive);
  return !!status.posActive;
}
