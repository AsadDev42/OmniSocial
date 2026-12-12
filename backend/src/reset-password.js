#!/usr/bin/env node
// Password bhool jao to server par chalao (email service lagi nahi hai):
//   node src/reset-password.js user@email.com
//   (password phir likho, wo command/history mein nahi jata)
// Puranay saaray login token bhi band ho jatay hain.
require('./load-env').loadEnv(); // Cycle 12 (327)
const { openDb } = require('./db');
const { hashPassword } = require('./auth');
const fs = require('fs');
const [email, argPassword] = process.argv.slice(2);
// Cycle 11 (314): password command mein likhne se wo shell history aur
// process list mein dikhta tha. Baghair password chalao to stdin se
// parhta hai. Purana tareeqa bhi chalta hai taake guide na tootay.
let password = argPassword;
if (!password && email) {
  try {
    process.stderr.write('Naya password likho aur Enter dabao: ');
    // Cycle 17 (463): terminal par likha password screen par nahi dikhta
    if (process.stdin.isTTY && process.stdin.setRawMode) {
      process.stdin.setRawMode(true);
      // Cycle 20 (530): byte byte parh kar har byte ko alag harf
      // samajhne se Urdu/emoji password bigar jata tha. Bytes jama
      // karke akhir mein UTF-8 banta hai, backspace poora harf hatata hai.
      const buf = Buffer.alloc(1); const bytes = [];
      let out = '';
      try {
        for (;;) {
          const n = fs.readSync(0, buf, 0, 1, null);
          if (!n) break;
          const b = buf[0];
          if (b === 10 || b === 13 || b === 4) break;
          if (b === 3) { bytes.length = 0; break; }
          if (b === 127 || b === 8) {
            const cur = Buffer.from(bytes).toString('utf8');
            const parts = [...cur]; parts.pop();
            bytes.length = 0; bytes.push(...Buffer.from(parts.join(''), 'utf8'));
          } else bytes.push(b);
        }
        out = Buffer.from(bytes).toString('utf8');
      } finally {
        process.stdin.setRawMode(false);
        process.stderr.write('\n');
      }
      password = out;
    } else {
      password = fs.readFileSync(0, 'utf8').split(/\r?\n/)[0];
    }
  } catch { password = ''; }
}
if (!email || !password || password.length < 8 || password.length > 128) {
  console.error('Istemaal: node src/reset-password.js email, phir password likho (8 se 128 characters)');
  process.exit(1);
}
const db = openDb();
const info = db.prepare(
  // Cycle 23 (601): CLI reset par verify token bhi band hota hai
  'UPDATE users SET password_hash = ?, token_version = token_version + 1, reset_token_hash = NULL, reset_expires_at = NULL, verify_token_hash = NULL, verify_expires_at = NULL WHERE email = ?'
).run(hashPassword(password), email.trim().toLowerCase());
if (!info.changes) { console.error('Ye email wala user nahi mila'); process.exit(1); }
console.log('Password badal gaya, puranay login band ho gaye.');
