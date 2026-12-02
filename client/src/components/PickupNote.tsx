// The pickup window of an approved request (contract F-10 4.2, 4.3, F10-D3): "Pick up by …" while
// APPROVED, "Not picked up by …" once EXPIRED; nothing for other states. Text, never colour alone.
import type { BorrowRequest } from "../api/requests";
import { formatDateTime } from "../format";

/** The sentence for `request`, or null when it has no pickup window to show. */
export function pickupText(request: Pick<BorrowRequest, "status" | "pickupBy">): string | null {
  if (!request.pickupBy) return null;
  if (request.status === "APPROVED") return `Pick up by ${formatDateTime(request.pickupBy)}`;
  if (request.status === "EXPIRED") return `Not picked up by ${formatDateTime(request.pickupBy)}`;
  return null;
}

/** A small line under a status badge, for lists and tables. */
export function PickupNote({ request }: { request: Pick<BorrowRequest, "status" | "pickupBy"> }) {
  const text = pickupText(request);
  if (!text) return null;
  return <small className={`kh-pickup${request.status === "EXPIRED" ? " is-expired" : ""}`}>{text}</small>;
}
