# Roster Maker

Makes monthly 12 and 24 hour duty rosters (M5 morning, K2 night, M11 24 hours, X day off asked for) for any number of teams. Works on phone and laptop, and offline after the first visit.

- **Roster**: month sheet with dates, weekdays and totals (M11 counts as 2), checks for rest and cover, undo. A duty done in another pool goes on an added line there. Any duty can carry your own text in brackets, such as M11 (S).
- **Copy**: choose boxes, rows or columns to copy, cut and paste, also to and from Excel (Ctrl+C, Ctrl+V on a laptop).
- **Senior link**: a special link for one fixed person, who can place M5, K2, M11 and X for everybody in all rosters and sends a reply link.
- **Ask doctors**: a link for the group, or one for each doctor, where a doctor can only mark X on own days and write a note.
- **WhatsApp**: links open WhatsApp with the text ready; Excel, PDF and picture go through the share menu of the device. Numbers are kept only in the browser and the backup file.
- **Files**: Excel, PDF, picture, and the upload layout of MICU Central Roster.

## Put it online
Settings, Pages, Deploy from a branch, `main`, `/ (root)`, Save.

## Where the data is
In the browser of each device (`localStorage`). No doctor's name is in this repository; keep it that way and never upload a backup file here. Links carry their data after `#`, which browsers do not send to the server, but anyone holding a link can read it.

## Files
`js/logic.js` rules and data, `js/export.js` files, `js/store.js` saving (the part to replace for Firebase), `js/app.js` screens. No build step. Tests: `node --test`.
