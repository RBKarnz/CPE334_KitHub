// One sentence per history entry and the "By" text (contract F-13 4.4, F13-D2, F13-D6). The API
// sends codes; the words live here, as the status badges' labels do.
import type { HistoryEntry } from "./api/history";
import type { UnitStatus } from "./api/units";
import { unitStatusLabel } from "./components/StatusBadge";

const REQUEST_TO: Record<string, string> = {
  APPROVED: "Approved",
  CANCELLED: "Cancelled",
  CHECKED_OUT: "Checked out",
  RETURNED: "All units returned",
  EXPIRED: "Expired: not picked up within 48 hours",
};

const unitLabel = (status: string | null) => (status ? unitStatusLabel(status as UnitStatus) ?? status : "?");

/** "Request created", "Rejected: <reason>", "KH-ARD-0007 (Arduino Uno R3) lent", "On loan → Maintenance" (4.4). */
export function eventText(e: HistoryEntry): string {
  if (e.entityType === "REQUEST") {
    if (e.action === "CREATED") return "Request created";
    if (e.action === "EDITED") return "Request edited";
    if (e.toStatus === "REJECTED") return e.details?.reason ? `Rejected: ${e.details.reason}` : "Rejected";
    if (e.toStatus && REQUEST_TO[e.toStatus]) return REQUEST_TO[e.toStatus];
  }
  if (e.entityType === "LOAN" && e.loan) {
    const tag = e.loan.unit.assetTag;
    if (e.action === "CREATED") return `${tag} (${e.loan.itemType.name}) lent`;
    if (e.toStatus === "RETURNED") {
      // The condition of this return is in the entry; the loan's own field is the fallback.
      const condition = e.details?.condition ?? e.loan.returnCondition;
      return condition ? `${tag} returned, ${condition.toLowerCase()}` : `${tag} returned`;
    }
  }
  if (e.entityType === "UNIT") {
    if (e.action === "CREATED") return "Unit added";
    if (e.action === "STATUS_CHANGED") return `${unitLabel(e.fromStatus)} → ${unitLabel(e.toStatus)}`;
  }
  // An entry no row of 4.4 names: its codes, so nothing is hidden.
  return [e.entityType.toLowerCase(), e.action.toLowerCase().replace("_", " "), e.toStatus].filter(Boolean).join(" ");
}

/**
 * Who acted: "System", "A Custodian" (a Custodian hidden in a Borrower's own view), "You" for the
 * signed-in user, else the display name (F13-D2).
 */
export function byText(e: HistoryEntry, viewerId: number | undefined): string {
  if (e.actorType === "SYSTEM") return "System";
  if (!e.actor) return "A Custodian";
  if (e.actor.id === viewerId) return "You";
  return e.actor.displayName;
}
