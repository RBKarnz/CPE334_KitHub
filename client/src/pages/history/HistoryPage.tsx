// History (/history), contract F-13 4.2 and 4.3: a Borrower's own requests and loans, newest first
// (F13-D1). A Custodian opens a Borrower's history from the Borrower's name on a request detail
// (/history?borrowerId=3); without borrowerId the page says so and makes no call (F13-D7).
import { useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchBorrowerHistory, fetchMyHistory } from "../../api/history";
import { useLoad } from "../../api/useLoad";
import { useAuth } from "../../auth/AuthProvider";
import { AsyncState } from "../../components/AsyncState";
import { PageHeader } from "../../components/PageHeader";
import { HistoryTable } from "./HistoryTable";

export function HistoryPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  if (user?.role === "CUSTODIAN") {
    const raw = params.get("borrowerId") ?? "";
    if (!/^[1-9]\d*$/.test(raw))
      return (
        <main className="container kh-main">
          <PageHeader>History</PageHeader>
          <div className="kh-panel kh-empty d-flex align-items-center gap-3">
            <i className="bi bi-person-lines-fill" aria-hidden="true" />
            <div>
              <p className="mb-1">Open a Borrower's history from one of their requests.</p>
              <Link to="/requests">All requests</Link>
            </div>
          </div>
        </main>
      );
    return <BorrowerHistoryView borrowerId={Number(raw)} viewerId={user.id} />;
  }
  return <BorrowerHistoryView borrowerId={null} viewerId={user?.id} />;
}

/** `borrowerId` null is the signed-in Borrower's own history. */
function BorrowerHistoryView({ borrowerId, viewerId }: { borrowerId: number | null; viewerId: number | undefined }) {
  const load = useCallback(() => (borrowerId === null ? fetchMyHistory() : fetchBorrowerHistory(borrowerId)), [borrowerId]);
  const history = useLoad(load);
  const entries = history.data?.entries ?? [];
  const b = history.data?.borrower;
  const own = borrowerId === null;

  return (
    <main className="container kh-main">
      <PageHeader>{own ? "My history" : b ? `History of ${b.displayName} (${b.username})` : "Borrower history"}</PageHeader>
      <AsyncState
        loading={history.loading && !history.data}
        error={history.error}
        onRetry={history.reload}
        isEmpty={entries.length === 0}
        empty={
          <>
            <p className="mb-1">Nothing has happened yet.</p>
            {own && <Link to="/catalog">Browse the catalog</Link>}
          </>
        }
      >
        {/* "You" only in the Borrower's own view; a Custodian sees every name (F13-D2). */}
        <HistoryTable entries={entries} viewerId={own ? viewerId : undefined} showRequest />
      </AsyncState>
    </main>
  );
}
