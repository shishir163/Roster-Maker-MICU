# Roster Maker

Makes monthly 12 and 24 hour duty rosters (M5 morning, K2 night, M11 24 hours, X day off asked for) for any number of teams. Works on phone and laptop, and offline after the first visit.

- **Roster**: month sheet with dates, weekdays and totals (M11 counts as 2), checks for rest and cover, undo. A duty done in another pool goes on an added line there. Any duty can carry your own text in brackets, such as M11 (S).
- **Copy**: choose boxes, rows or columns to copy, cut and paste, also to and from Excel (Ctrl+C, Ctrl+V on a laptop).
- **Fixed roster** (specialists): the 28 day sequence that repeats all year, for any month or date, with the names of its lines editable from a month on. Only for the admin, not in the files.
- **Extra duties** (other rosters): the admin types for each month who did more or less (+1, -3). The app adds it to the old balance and shows both beside the totals. Not in the files.
- **Send to MICU Roster**: writes a finished month into the MICU Roster app, matched by ID. First it shows what would change there. Only M5, K2 and M11 go.
- **Blank sheet link**: a link for anybody the admin chooses. It opens a blank sheet where M5, K2, M11 and X can be placed for everybody in all rosters, and sends a reply link.
- **WhatsApp**: links open WhatsApp with the text ready; Excel, PDF and picture go through the share menu of the device. Numbers are kept only in the browser and the backup file.
- **Files**: Excel, PDF, picture, and the upload layout of MICU Central Roster.

## Put it online
Settings, Pages, Deploy from a branch, `main`, `/ (root)`, Save.

## Where the data is
In the browser of each device (`localStorage`). No doctor's name is in this repository; keep it that way and never upload a backup file here. Links carry their data after `#`, which browsers do not send to the server, but anyone holding a link can read it.

## Files
`js/logic.js` rules and data, `js/export.js` files, `js/store.js` saving (the part to replace for Firebase), `js/app.js` screens. No build step. Tests: `node --test`.

## Online saving

`js/cloud.js` keeps one account's roster the same on all its devices, live, with Firebase (email sign-in and Firestore). It uses the Firebase project of the MICU Roster app (`js/firebase-config.js`) and the admin account of that app. The Firestore rules, kept in the Firebase console, let only the admin open the rosters. Requests that doctors write in the MICU Roster app (`requests` collection) arrive under Requests. `js/firebase.js` is the Firebase web SDK 13.5.1 bundled with esbuild (Apache 2.0). Changes are sent box by box, so work done offline on one device does not wipe out the other.
