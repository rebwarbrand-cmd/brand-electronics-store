import fs from 'node:fs';
// Post-export wiring for the split front:
//   dist/index.html  (the expo SPA shell) is copied to app.html — the worker serves it
//   at the extensionless alias /app for every store route
//   web/landing.html becomes dist/landing-index.html — served at / through the same trick
// public/_worker.js (copied into dist by the export itself) does the routing.
const shell = fs.readFileSync('dist/index.html', 'utf8');
fs.writeFileSync('dist/app.html', shell);
fs.copyFileSync('web/landing.html', 'dist/landing-index.html');
console.log('landing wired: / -> landing, everything else -> store shell');
