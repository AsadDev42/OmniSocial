// Entry point: node src/server.js  (ya npm start)
// Cycle 12 (327): .env loader ab shared hai (load-env.js),
// server, MCP aur CLI teeno wohi parhtay hain.
require('./load-env').loadEnv();

const { openDb } = require('./db');
const { createApp } = require('./app');
const { startScheduler } = require('./scheduler');

const rawPort = String(process.env.PORT || '3000').trim();
const port = /^\d+$/.test(rawPort) ? Number(rawPort) : NaN;
// Cycle 9 (269): ghalat PORT par saaf error, aur default sirf is machine
// par sunta hai. Bahar kholna ho to HOST=0.0.0.0 jaan boojh kar lagao
// (reverse proxy ke peeche aam tor par yehi hota hai).
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be a number between 1 and 65535, for example PORT=3000');
  process.exit(1);
}
const host = process.env.HOST || '127.0.0.1';
const schedulerMode = String(process.env.OMNI_SCHEDULER_MODE ?? '').trim() || 'active';
if (!['active', 'off'].includes(schedulerMode)) {
  console.error('OMNI_SCHEDULER_MODE must be active or off.');
  process.exit(1);
}
const db = openDb();
const app = createApp(db, { schedulerMode });
const { loadKey } = require('./crypto-box');
let tokenKey;
try { tokenKey = loadKey(null, process.env.JWT_SECRET); } catch (err) { db.close(); throw err; }
// Cycle 17 (462): scheduler tab shuru hota hai jab server asal mein sun
// raha ho, port busy ho to publish round pehle nahi chal jata
let schedulerTimer = null;
const server = app.listen(port, host, () => {
  if (schedulerMode === 'active') schedulerTimer = startScheduler(db, 60 * 1000, { key: tokenKey, mediaStorage: app.locals.mediaStorage });
  console.log(`OmniSocial backend is running: http://${host}:${port}`);
});
// Cycle 11 (313): port pehle se istemal mein ho to lamba stack nahi,
// saaf wajah ati hai. Band honay par scheduler aur database saaf
// band hotay hain, chalti request ko thoda waqt milta hai.
server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE'
    ? `Port ${port} is already in use, set a different PORT or stop the old server`
    : `Server failed to start: ${err.message}`);
  try { db.close(); } catch { /* pehle se band */ }
  process.exit(1);
});
let closing = false;
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    if (closing) return;
    closing = true;
    const stopSchedulerDrain = schedulerTimer && typeof schedulerTimer.stop === 'function'
      ? schedulerTimer.stop()
      : (schedulerTimer ? (clearInterval(schedulerTimer), Promise.resolve()) : Promise.resolve());
    // Cycle 36 (894): keep-alive wali khali connections server ko
    // 10 second tak latka deti theen aur force-exit DB band kiye
    // baghair ho jata tha. Khali connection foran band, chalti
    // request aur scheduler tick ko waqt milta hai, force par bhi DB pehle band hai.
    const force = setTimeout(() => {
      try { db.close(); } catch { /* pehle se band */ }
      process.exit(0);
    }, 10000);
    force.unref();
    const serverClosed = new Promise((resolve) => server.close(() => resolve()));
    if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
    Promise.allSettled([serverClosed, stopSchedulerDrain]).then(() => {
      try { db.close(); } catch { /* pehle se band */ }
      process.exit(0);
    });
  });
}
