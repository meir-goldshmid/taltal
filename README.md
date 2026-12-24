# תלתל

CRM לסלון פאות: לקוחות, מחירון, קבלת פאות, תשלומים, חובות, הוצאות, הודעות בוואטסאפ וגיבוי אוטומטי ל-Google Sheets.

https://meir-goldshmid.github.io/taltal/

Static PWA, no build and no server. Data lives in IndexedDB on the device.

- `js/store.js` data, sums, undo. `js/wig.js` the drawn wig and animations. `js/ui.js` sheets, back button, toasts. `js/app.js` pages and forms.
- `js/sync.js` sends every change to the owner's own Google Sheet through `js/sheet-script.txt`, an Apps Script they paste into that sheet. One version is kept per phone per day, photos go to a Drive folder.
- `js/plan.js` the calendar: minutes per service, hours per day, first day with room, holidays.
- `preview.cmd` opens a local phone-sized preview with sample data (`preview.html`, `?demo`). It never touches real data.
- The app is a share target: a contact card shared from the phone arrives through `sw.js` (`/share`).
- On every release bump `VERSION` in `sw.js`, and add new files to `FILES` there.
- Tests: `cd tests`, `npm i`, `npm test` (needs Chrome installed). Every part runs in parallel, screenshots land in `tests/shots`.
