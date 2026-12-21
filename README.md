# NRV Dash

This is a static HTML, CSS and JavaScript application. Serve this directory over HTTP with `python -m http.server 8000` or any static web server. There is no build step.

- [Overview](index.html) opens after the existing Firebase login. Use the existing authorized hosting origin for authentication. **Dispatch boards** opens the existing editable interface. **Open in source** opens a specific record there. **Overview** returns to your filters.
- [Sample data](demo.html) runs offline, including from a local file. Its eight work items and two events come from `sample.js`. It never loads Firebase or contacts a calendar.
- Run `node --test work-model.test.js` with Node 20 or newer. The tests use a fixed local clock and mock the source subscription contract.

## Data and permissions

The original sign-in and Firestore permissions apply to the four board collections. The overview subscribes to the same snapshots as the dispatch boards. Refresh reconnects the listeners and waits for server confirmation. It does not run the office email import. The toolbar timestamp reports the dashboard read. Source import timestamps remain on the dispatch boards.

| Board | Firestore collection | Deadline | Completion evidence |
| --- | --- | --- | --- |
| Airport pickups | shipments | None. Use Needs action for dispatch and terminal alerts. | pickedUpAt |
| NRV pick ups | pickups | pickupDate, timed for an explicit appointment in readyNote | No reliable timestamp yet |
| Samples | deliveries | dueDate and any explicit time in dueNote | deliveredAt |
| Trailers | trailers | None. Use Needs action for trailers to retrieve. | backAt |

The browser's local day determines deadlines. Only dated completion events with a Firestore timestamp or unambiguous ISO timestamp count toward the chart. The chart is hidden when no such evidence exists. Cancelled items are excluded. The existing boards treat “Past - no update” as closed but still flag it for follow-up.

The overview derives urgency from deadlines, blockers and the existing Needs action rules. Check, Off list - check, Arrived - not ready and Not ready yet are treated as blockers. Driver names come from driverName. The shared login has no individual assignment identity. Saved views retain board, queue filter and sort by role on this device. Search text and live driver names are excluded.

## Integration points

- `index.html` provides authorized board snapshots and source navigation to `mountDashboard`. The overview itself receives no database write API.
- `work-model.js` maps board fields, classifies deadlines and manages refreshes. Add a reliable NRV warehouse arrival timestamp there when available.
- `dashboard.js` renders the accessible queue, filters, detail panel, schedule and chart. Provide authorized calendar events through the events option, linked to a board and record key as in `sample.js`. Live schedules currently use deadlines.
- `dashboard.css` is scoped to the overview. The dispatch boards retain their existing theme switch and controls.

Before release, exercise the signed-in dashboard with a test account and check desktop and mobile widths. Check search with Ctrl or Cmd + K, arrow keys, Enter and Escape, then verify the return from source view without editing a record.
