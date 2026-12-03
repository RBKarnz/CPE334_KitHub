// The history table of both F-13 pages (contract 4.2, 4.3): Time, Event, optionally Request, By.
// Below 768 px the rows become cards (SR-04), as on the Overdue page.
import { Link } from "react-router-dom";
import type { HistoryEntry } from "../../api/history";
import { formatDateTime } from "../../format";
import { byText, eventText } from "../../historyText";

export function HistoryTable({
  entries,
  viewerId,
  showRequest,
}: {
  entries: HistoryEntry[];
  viewerId: number | undefined;
  showRequest: boolean;
}) {
  return (
    <div className="kh-panel">
      <div className="table-responsive">
        <table className="table align-middle kh-table kh-table-cards" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Time</th>
              <th scope="col" role="columnheader">Event</th>
              {showRequest && <th scope="col" role="columnheader">Request</th>}
              <th scope="col" role="columnheader">By</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {entries.map((e) => (
              <tr key={e.id} role="row">
                <td data-label="Time" role="cell" className="kh-nowrap">
                  {formatDateTime(e.occurredAt)}
                </td>
                <td data-label="Event" role="cell">
                  {eventText(e)}
                </td>
                {showRequest && (
                  <td data-label="Request" role="cell">
                    {e.request && <Link to={`/requests/${e.request.id}`}>Request #{e.request.id}</Link>}
                  </td>
                )}
                <td data-label="By" role="cell" className={e.actor ? undefined : "text-body-secondary"}>
                  {byText(e, viewerId)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
