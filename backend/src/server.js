// Entry point: node src/server.js  (ya npm start)
const fs = require('fs');
const path = require('path');

// Chhota .env loader, koi dotenv package nahi
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { openDb } = require('./db');
const { createApp } = require('./app');
const { startScheduler } = require('./scheduler');

const port = Number(process.env.PORT || 3000);
// Cycle 9 (269): ghalat PORT par saaf error, aur default sirf is machine
// par sunta hai. Bahar kholna ho to HOST=0.0.0.0 jaan boojh kar lagao
// (reverse proxy ke peeche aam tor par yehi hota hai).
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT 1 se 65535 ke darmiyan number ho, maslan PORT=3000');
  process.exit(1);
}
const host = process.env.HOST || '127.0.0.1';
const db = openDb();
const app = createApp(db);
const { loadKey } = require('./crypto-box');
startScheduler(db, 60 * 1000, { key: loadKey(null, process.env.JWT_SECRET) });
app.listen(port, host, () => console.log(`OmniSocial backend chal raha hai: http://${host}:${port}`));
