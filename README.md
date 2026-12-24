# תלתל

CRM לסלון פאות: לקוחות, מחירון, קבלת פאות, תשלומים, חובות, הוצאות והודעות בוואטסאפ.

https://meir-goldshmid.github.io/taltal/

Static PWA, no build and no server. All data stays in IndexedDB on the device; backup and restore are in Settings.

- `js/store.js` data, sums, undo. `js/wig.js` the drawn wig and animations. `js/ui.js` sheets, back button, toasts. `js/app.js` pages and forms.
- On every release bump `VERSION` in `sw.js`, and add new files to `FILES` there.
