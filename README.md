# NRV Dash

This is a static HTML, CSS and JavaScript application. Serve this directory over HTTP with `python -m http.server 8000` or any static web server. There is no build step.

- [Overview](index.html) opens after the existing Firebase login. Use the existing authorized hosting origin for authentication. **Open dispatch** opens the existing editable interface. **Open in source** opens a specific record there. **Overview** returns to your filters.
- [Sample data](demo.html) runs offline, including from a local file. The default preview uses eight fictional dispatch records and two scheduled events. Use **Sample data → Task examples** to see the original work items. Both examples use local fixtures from `sample.js` and make no Firebase or calendar requests. The sample deadlines and activity are illustrative.
- Run `node --test work-model.test.js` with Node 20 or newer. The tests use a fixed local clock and mock the source subscription contract.

## Using the dashboard

- **Needs action** shows the reason each record was flagged. Airport, NRV pick ups, Samples and Trailers open the corresponding filtered lists.
- **Open by type** shows the distribution of open work for the current search, type and driver. Hover over a segment or focus a legend entry to see its percentage. Select a segment or label to open that queue. The counts on the left always cover the full dispatch workspace.
- The dashboard opens on **Needs action**. Each load has next-step buttons (Assign driver, Picked up, Arrived and so on), the same ones as on the dispatch boards, with Undo.
- **Trailers** show how long they have been sitting at their location instead of a due date. The ones to get back come first, then the longest stay.
- Click **Overdue**, **Due today**, **On hold** or **Open work** and the queue becomes floating glass cards in labelled columns: Airport pickups, NRV pick ups, Samples / Marketing and Trailers. Click the same card again to go back. **Needs action** always shows them.
- The **refresh** button asks the office PC to run the email checks (Airport, NRV pick ups, Samples, Trailers) and shows its progress. The PC must be on and signed in.
- **NRV pick ups and samples** show in small text when the first email about them came in.
- Click the **status** of any load, open or closed, to pick another one. **Finished** statuses complete the load, and picking an open status brings it back. The email sync leaves a status picked this way alone.
- Light mode is the default. **Dark mode** saves one choice on this device for the sign-in, the Overview and the boards.

- Hover over a metric, board, driver, status or work item to preview the matching work. Use the chevron for quick details, or open the title for notes, activity and source fields. Click a metric or board to widen and filter the queue.
- Hover over a board icon in the queue to reveal a pin, or use **Pin to compare** in an expanded row. The floating panel keeps the two most recent pins across filters. Drag its header to move it, minimize it or reset its position. Pins clear on reload and when records become unavailable.
- Press Ctrl+K or Cmd+K for quick search across accessible boards. Use arrow keys and Enter to open a result. Escape dismisses a preview, dialog or expanded panel. The bell shows overdue, on-hold and flagged open work in the current scope.
- Use the 7, 30 or 90 day controls and hover, tap or use the arrow keys to inspect completion counts. The glass illustrations use inline SVG and CSS. Motion follows the system reduced-motion preference.

## Data and permissions

The original sign-in and Firestore permissions apply to the four board collections. The overview subscribes to the same snapshots as the dispatch boards. Reload (the round arrow) reconnects the listeners and waits for server confirmation. It does not check for new emails; the office PC does that on its own schedule. The toolbar shows when emails were last checked, using the oldest of the four boards, and turns to a warning after 90 minutes.

| Board | Firestore collection | Deadline | Completion evidence |
| --- | --- | --- | --- |
| Airport pickups | shipments | None. Use Needs action for dispatch and terminal alerts. | pickedUpAt |
| NRV pick ups | pickups | pickupDate, timed for an explicit appointment in readyNote | No reliable timestamp yet |
| Samples | deliveries | dueDate and any explicit time in dueNote | deliveredAt |
| Trailers | trailers | None. Use Needs action for trailers to retrieve. | backAt |

The browser's local day determines deadlines. Only dated completion events with a Firestore timestamp or unambiguous ISO timestamp count toward the chart. The chart is hidden when no such evidence exists. Cancelled items are excluded. The existing boards treat “Past - no update” as closed but still flag it for follow-up.

An airport load is due the day it is ready to pick up: its release date, or until it is released the ready day on the AIR FREIGHT list. With neither it shows "No date".

The overview derives urgency from deadlines, holds and the existing Needs action rules. Check, Off list - check, Arrived - not ready and Not ready yet count as **On hold** (called `blocked` in the code). Driver names come from driverName. The shared login has no individual assignment identity. Saved views retain board, queue filter and sort by role on this device. Search text and live driver names are excluded.

## Integration points

- `index.html` provides authorized board snapshots and source navigation to `mountDashboard`. The overview itself receives no database write API: its next-step buttons call `act(item, step)` and its status menu calls `setStatus(item, status)`, which run the same code as the dispatch boards.
- `work-model.js` maps board fields, classifies deadlines and manages refreshes. Add a reliable NRV warehouse arrival timestamp there when available.
- `dashboard.js` renders the accessible queue, filters, detail panel, schedule and chart. Provide authorized calendar events through the events option, linked to a board and record key as in `sample.js`. Live schedules currently use deadlines.
- `dashboard.css` is scoped to the overview. `dispatch.css` styles the dispatch boards and sign-in with the same colours.

Before release, exercise the signed-in dashboard with a test account and check desktop and mobile widths. Check search with Ctrl or Cmd + K, arrow keys, Enter and Escape, then verify the return from source view without editing a record.
