import { pos } from "@/services/pos";

import { setPosActive } from "./pos-status-store";
import { useSession } from "./session-store";

export { setPosActive, usePos } from "./pos-status-store";

export async function refreshPosStatus() {
  const user = useSession.getState().user;
  const status = await pos.status();
  if (useSession.getState().user === user) setPosActive(!!status.posActive);
  return !!status.posActive;
}
