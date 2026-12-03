// Unit history (/units/:id/history), Custodian only, contract F-13 4.3 (FR-27): the unit with its
// item type and state, its loans and every entry that names it, newest first (F13-D1, F13-D8).
import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fetchUnitHistory, type UnitLoan } from "../../api/history";
import { useLoad } from "../../api/useLoad";
import { AsyncState } from "../../components/AsyncState";
import { PageHeader } from "../../components/PageHeader";
import { UnitStatusBadge } from "../../components/StatusBadge";
import { formatDateTime } from "../../format";
import { HistoryTable } from "./HistoryTable";

const person = (u: { displayName: string; username: string }) => (
  <>
    {u.displayName} <span className="text-body-secondary">({u.username})</span>
  </>
);

function LoansTable({ loans }: { loans: UnitLoan[] }) {
  return (
    <div className="kh-panel">
      <div className="table-responsive">
        <table className="table align-middle kh-table kh-table-cards" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Request</th>
              <th scope="col" role="columnheader">Borrower</th>
              <th scope="col" role="columnheader">Checked out</th>
              <th scope="col" role="columnheader">Due</th>
              <th scope="col" role="columnheader">Returned</th>
              <th scope="col" role="columnheader">Condition</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {loans.map((l) => (
              <tr key={l.id} role="row">
                <td data-label="Request" role="cell">
                  <Link to={`/requests/${l.request.id}`}>Request #{l.request.id}</Link>
                </td>
                <td data-label="Borrower" role="cell">
                  {person(l.borrower)}
                </td>
                <td data-label="Checked out" role="cell">
                  {formatDateTime(l.checkedOutAt)}
                  <div className="small text-body-secondary">by {l.checkedOutBy.displayName}</div>
                </td>
                <td data-label="Due" role="cell">
                  {formatDateTime(l.dueAt)}
                </td>
                <td data-label="Returned" role="cell">
                  {l.returnedAt ? (
                    <>
                      {formatDateTime(l.returnedAt)}
                      {l.returnedBy && <div className="small text-body-secondary">by {l.returnedBy.displayName}</div>}
                    </>
                  ) : (
                    <span className="text-body-secondary">On loan</span>
                  )}
                </td>
                <td data-label="Condition" role="cell">
                  {l.returnCondition === "DAMAGED" ? (
                    "Damaged"
                  ) : l.returnCondition === "GOOD" ? (
                    "Good"
                  ) : (
                    // An ACTIVE loan has no condition yet; an empty cell read as a bare "Condition:" card label.
                    <span className="text-body-secondary">Not returned yet</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: string }) => (
  <div className="kh-panel kh-empty d-flex align-items-center gap-3">
    <i className="bi bi-inbox" aria-hidden="true" />
    <div>{children}</div>
  </div>
);

export function UnitHistoryPage() {
  const { id: rawId } = useParams();
  const id = /^[1-9]\d*$/.test(rawId ?? "") ? Number(rawId) : null;
  // An id that is not a positive integer never reaches the API.
  const load = useCallback(
    () => (id === null ? Promise.reject(new ApiError(404, "NOT_FOUND", "Unit not found.")) : fetchUnitHistory(id)),
    [id],
  );
  const history = useLoad(load);
  const h = history.data;

  return (
    <main className="container kh-main">
      <PageHeader>
        {h ? (
          <>
            <span className="kh-tag">{h.unit.assetTag}</span> <UnitStatusBadge status={h.unit.status} />
          </>
        ) : (
          "Unit history"
        )}
      </PageHeader>
      <AsyncState
        loading={history.loading && !h}
        error={history.error}
        onRetry={history.reload}
        isEmpty={false}
        empty={null}
      >
        {h && (
          <>
            <p className="kh-meta">
              <Link to={`/catalog/item-types/${h.unit.itemType.id}`}>{h.unit.itemType.name}</Link>
            </p>
            <section className="mt-4">
              <h2 className="h5">Loans</h2>
              {h.loans.length === 0 ? <Empty>No loans yet.</Empty> : <LoansTable loans={h.loans} />}
            </section>
            <section className="mt-4">
              <h2 className="h5">History</h2>
              {h.entries.length === 0 ? (
                <Empty>No history yet.</Empty>
              ) : (
                <HistoryTable entries={h.entries} viewerId={undefined} showRequest={false} />
              )}
            </section>
          </>
        )}
      </AsyncState>
    </main>
  );
}
