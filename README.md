# NRV Dash

A static site: HTML, CSS and JavaScript, served by GitHub Pages. Only the overview is built from source (see below); nothing has to be built to serve the site.

- [Overview](index.html) opens after the Firebase login. **Edit and add loads** opens the editable boards, **Edit this load** opens one load there, and **Overview** comes back.
- [Sample data](demo.html) shows made-up loads and makes no Firebase requests.
- [Original look](classic/index.html) is the complete site as it was before the new look (Dec 23 2026, tag `original-look`). It uses the same login and the same loads. To go back to it for everyone, copy the files in `classic` over the ones here.
- Run `node --test work-model.test.js` with Node 20 or newer.

## Using the overview

- **Overview** and **Needs action** list what needs someone, most urgent first, with the reason and the next-step buttons (Assign driver, Picked up, Arrived and so on). Every change has Undo.
- **Overdue**, **Due today** and **On hold** filter the list. Click the same tile again to go back.
- Click the **status** of any load, open or closed, to pick another one. **Finished** statuses complete the load, and picking an open status brings it back. The email sync leaves a status picked this way alone.
- Click a load for its details and history.
- **Search** (Ctrl K or /) finds open and closed loads on the Overview. Sort and driver are in the menu beside the list title.
- The black card counts loads due today, plus anything recorded as finished today. Late loads are not counted.
- **Trailers** show how long they have been sitting. **Reclamation** shows how long ago Loblaws rejected the load, with the trailer number in the status once it is known.
- The **refresh** button asks the office PC to run the email checks and shows its progress. The PC must be on and signed in.
- **Dark mode** saves one choice on this device for the sign-in, the overview and the boards.

## Data and permissions

The original sign-in and Firestore permissions apply to the four board collections. The overview subscribes to the same snapshots as the dispatch boards. The round arrow reconnects the listeners and waits for server confirmation. It does not check for new emails; the office PC does that on its own schedule. The line beside it shows when emails were last checked, using the oldest of the boards, with an amber dot after 90 minutes.

| Board | Firestore collection | Deadline | Completion evidence |
| --- | --- | --- | --- |
| Airport pickups | shipments | None. Use Needs action for dispatch and terminal alerts. | pickedUpAt |
| NRV pick ups | pickups | pickupDate, timed for an explicit appointment in readyNote | No reliable timestamp yet |
| Samples | deliveries | dueDate and any explicit time in dueNote | deliveredAt |
| Trailers | trailers | None. Use Needs action for trailers to retrieve. | backAt |

The browser's local day determines deadlines. Only dated completion events with a Firestore timestamp or unambiguous ISO timestamp give a load a finish time. The existing boards treat “Past - no update” as closed but still flag it for follow-up.

An airport load is due the day it is ready to pick up: its release date, or until it is released the ready day on the AIR FREIGHT list. With neither it shows "No date".

The overview derives urgency from deadlines, holds and the existing Needs action rules. Check, Off list - check, Arrived - not ready and Not ready yet count as **On hold** (called `blocked` in the code). Driver names come from driverName. The shared login has no individual assignment identity.

## Files

- `index.html` has the sign-in, the boards and all saving. It gives the overview its data and actions through `mountDashboard(host, config)`: `act(item, step)`, `setStatus(item, status)`, `subscribe`, `askRefresh` and `openSource`. The overview never writes to the database itself.
- `work-model.js` maps board fields, classifies deadlines and manages refreshes.
- `overview.js`, `overview.css` and `geist.woff2` are the built overview. Do not edit them: change `overview-src` and build.
- `overview-src` is the source (React, Tailwind CSS, shadcn/ui, Motion). Copy it outside OneDrive first, because `npm install` adds thousands of files. Then run `npm install` and `npm run build`, copy the three files from `dist` here and raise the `?v=` numbers in `index.html` and `demo.html`.
- `dispatch.css` styles the sign-in and the boards. It sits in the lowest CSS layer and the overview's styles stay inside `.nrv`, so neither changes the other.
