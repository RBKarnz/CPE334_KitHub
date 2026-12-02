// Overdue, the Custodian's list of requests past their due date (contract F-11 4.4, FR-22): one row
// per request with the units not yet returned, the due date and the days overdue (F11-D9), in the
// order the API returns (earliest due first, F11-D8). Below 768 px the rows become cards (SR-04).
import { Link } from "react-router-dom";
import { fetchOverdueRequests, type BorrowRequest } from "../../api/requests";
import { useLoad } from "../../api/useLoad";
import { AsyncState } from "../../components/AsyncState";
import { PageHeader } from "../../components/PageHeader";
import { daysOverdueText, formatDateTime } from "../../format";

/** The ACTIVE loans of a request, with their item type: the units not yet returned. */
function unitsOut(r: BorrowRequest) {
  return r.lines.flatMap((line) =>
    line.loans.filter((loan) => loan.status === "ACTIVE").map((loan) => ({ loan, itemType: line.itemType.name })),
  );
}

/** The earliest due date among the units not yet returned (every loan of a request shares it, F-07). */
function earliestDue(r: BorrowRequest): string | null {
  const due = unitsOut(r).map(({ loan }) => loan.dueAt).sort();
  return due[0] ?? r.dueAt;
}

export function OverduePage() {
  const overdue = useLoad(fetchOverdueRequests);
  const items = overdue.data ?? [];

  return (
    <main className="container kh-main">
      <PageHeader>Overdue</PageHeader>
      <AsyncState
        loading={overdue.loading && !overdue.data}
        error={overdue.error}
        onRetry={overdue.reload}
        isEmpty={items.length === 0}
        empty="No request is overdue."
      >
        <div className="kh-panel">
          <div className="table-responsive">
            <table className="table align-middle kh-table kh-table-cards" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Request</th>
                  <th scope="col" role="columnheader">Borrower</th>
                  <th scope="col" role="columnheader">Units not returned</th>
                  <th scope="col" role="columnheader">Due</th>
                  <th scope="col" role="columnheader">Overdue</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map((r) => {
                  const due = earliestDue(r);
                  return (
                    <tr key={r.id} role="row">
                      <td data-label="Request" role="cell">
                        <Link to={`/requests/${r.id}`}>#{r.id}</Link>
                      </td>
                      <td data-label="Borrower" role="cell">
                        {r.borrower.displayName} <span className="text-body-secondary">({r.borrower.username})</span>
                      </td>
                      <td data-label="Units not returned" role="cell">
                        {unitsOut(r).map(({ loan, itemType }) => (
                          <div key={loan.id}>
                            <span className="kh-tag">{loan.unit.assetTag}</span>{" "}
                            <span className="text-body-secondary">{itemType}</span>
                          </div>
                        ))}
                      </td>
                      <td data-label="Due" role="cell">
                        {due && formatDateTime(due)}
                      </td>
                      <td data-label="Overdue" role="cell" className="kh-overdue-days">
                        {due && daysOverdueText(due)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </AsyncState>
    </main>
  );
}
