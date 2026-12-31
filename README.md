# Roster Maker

Makes monthly 12 and 24 hour duty rosters (M5 morning, K2 night, M11 24 hours, X day off asked for) for any number of teams. Works on phone and laptop, and offline after the first visit.

- **Roster**: month sheet with dates, weekdays and totals (M11 counts as 2), checks for rest and cover, undo. A duty done in another pool goes on an added line there. Any duty can carry your own text in brackets, such as M11 (S).
- **Copy**: choose boxes, rows or columns to copy, cut and paste, also to and from Excel (Ctrl+C, Ctrl+V on a laptop).
- **Send blank**: a link with the blank roster. The other person places duties and sends a reply link.
- **Requests**: a link where each doctor picks days off and sends a reply link.
- **Files**: Excel, PDF, picture, and the upload layout of MICU Central Roster.

## Put it online
Settings, Pages, Deploy from a branch, `main`, `/ (root)`, Save.

## Where the data is
In the browser of each device (`localStorage`). No doctor's name is in this repository; keep it that way and never upload a backup file here. Links carry their data after `#`, which browsers do not send to the server, but anyone holding a link can read it.

## Files
`js/logic.js` rules and data, `js/export.js` files, `js/store.js` saving (the part to replace for Firebase), `js/app.js` screens. No build step. Tests: `node --test`.
