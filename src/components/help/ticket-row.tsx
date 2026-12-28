import { router } from "expo-router";

import { FlatRow } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { ticketCategoryLabel, ticketStatusLabel, type Ticket, type TicketStatus } from "@/services/support";
import { colors } from "@/theme";

export const ticketStatusColor: Record<TicketStatus, string> = {
  OPEN: colors.tealDeep,
  IN_PROGRESS: colors.tealDeep,
  WAITING_MERCHANT: colors.warning,
  RESOLVED: colors.success,
  CLOSED: colors.muted,
};

export function TicketRow({ ticket }: { ticket: Ticket }) {
  return (
    <FlatRow dot={ticketStatusColor[ticket.status]} title={ticketCategoryLabel[ticket.category]}
      subtitle={`${ticketStatusLabel[ticket.status]} · ${dateTime(ticket.updatedAt)}`} chevron
      onPress={() => router.push({ pathname: "/help/[id]", params: { id: ticket.id } })} testID={`ticket-${ticket.id}`} />
  );
}
