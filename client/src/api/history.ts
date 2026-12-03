// History per unit and per Borrower (contract F-13 3.4, 5.1, 5.2). The API sends codes; the
// sentences are made in the client (F13-D6, ../historyText.ts).
import { apiFetch } from "./client";
import type { UserSummary } from "./requests";
import type { UnitStatus } from "./units";

/** One history item of contract 3.4. `actor` null is the System, or a Custodian in a Borrower's own view. */
export interface HistoryEntry {
  id: number;
  occurredAt: string;
  actorType: "USER" | "SYSTEM";
  actorRole: "BORROWER" | "CUSTODIAN" | null;
  actor: UserSummary | null;
  entityType: "REQUEST" | "UNIT" | "LOAN";
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  details: { reason?: string; condition?: string } | null;
  request: { id: number } | null;
  loan: {
    id: number;
    unit: { id: number; assetTag: string };
    itemType: { id: number; name: string };
    returnCondition: "GOOD" | "DAMAGED" | null;
  } | null;
}

export interface BorrowerHistory {
  borrower: UserSummary;
  entries: HistoryEntry[];
}

export interface UnitLoan {
  id: number;
  status: "ACTIVE" | "RETURNED";
  request: { id: number };
  borrower: UserSummary;
  checkedOutAt: string;
  checkedOutBy: UserSummary;
  dueAt: string;
  returnedAt: string | null;
  returnedBy: UserSummary | null;
  returnCondition: "GOOD" | "DAMAGED" | null;
}

export interface UnitHistory {
  unit: { id: number; assetTag: string; status: UnitStatus; itemType: { id: number; name: string } };
  loans: UnitLoan[];
  entries: HistoryEntry[];
}

/** GET /api/history: the signed-in Borrower's own history (5.2, F13-D3). */
export const fetchMyHistory = () => apiFetch<BorrowerHistory>("/history");

/** GET /api/history?borrowerId=: a Borrower's history for a Custodian (5.2). */
export const fetchBorrowerHistory = (borrowerId: number) => apiFetch<BorrowerHistory>(`/history?borrowerId=${borrowerId}`);

/** GET /api/units/:id/history: a unit, its loans and its entries, Custodian only (5.1). */
export const fetchUnitHistory = (unitId: number) => apiFetch<UnitHistory>(`/units/${unitId}/history`);
