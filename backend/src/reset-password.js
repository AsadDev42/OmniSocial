#!/usr/bin/env node
// Password bhool jao to server par chalao (email service lagi nahi hai):
//   node src/reset-password.js user@email.com
//   (password phir likho, wo command/history mein nahi jata)
// Puranay saaray login token bhi band ho jatay hain.
require('./load-env').loadEnv(); // Cycle 12 (327)
const { openDb } = require('./db');
const { hashPassword } = require('./auth');
const fs = require('fs');
const [email, argPassword, ...extraArgs] = process.argv.slice(2); // Cycle 33 (820)
// Cycle 11 (314): password command mein likhne se wo shell history aur
// process list mein dikhta tha. Baghair password chalao to stdin se
// parhta hai. Purana tareeqa bhi chalta hai taake guide na tootay.
let password = argPassword;
if (!password && email) {
  try {
    process.stderr.write('Enter the new password and press Enter: ');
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
            // Cycle 33 (820): backspace poora grapheme hatata hai,
            // emoji/Urdu jora aadha nahi rehta
            const seg = typeof Intl !== 'undefined' && Intl.Segmenter
              ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
            const parts = seg ? [...seg.segment(cur)].map((x) => x.segment) : [...cur];
            parts.pop();
            bytes.length = 0; bytes.push(...Buffer.from(parts.join(''), 'utf8'));
          } else if (bytes.length <= 8192) bytes.push(b); // Cycle 35 (873)
        }
        out = Buffer.from(bytes).toString('utf8');
      } finally {
        process.stdin.setRawMode(false);
        process.stderr.write('\n');
      }
      password = out;
    } else {
      // Cycle 35 (873): 10 MB wali pipe poori memory mein nahi
      // ati, pehli line ki had tak hi parhta hai
      const chunks35 = []; let total35 = 0; const buf35 = Buffer.alloc(4096);
      for (;;) {
        const n35 = fs.readSync(0, buf35, 0, buf35.length, null);
        if (!n35) break;
        const part35 = buf35.subarray(0, n35);
        const nl35 = part35.indexOf(10);
        const take35 = nl35 >= 0 ? part35.subarray(0, nl35) : part35;
        if (total35 <= 8192) chunks35.push(Buffer.from(take35.subarray(0, 8193 - total35)));
        total35 += take35.length;
        if (nl35 >= 0 || total35 > 8192) break;
      }
      password = total35 > 8192 ? 'x'.repeat(129)
        : Buffer.concat(chunks35).toString('utf8').replace(/\r$/, '');
    }
  } catch { password = ''; }
}
const pwSeg = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
// Cycle 35 (873): bohat lamba password poora segment nahi hota,
// 129 gin kar hi mana ho jata hai
let pwLen = 0;
if (password) {
  if (pwSeg) { for (const _s35 of pwSeg.segment(password)) { pwLen++; if (pwLen > 128) break; } }
  else pwLen = Math.min(129, [...password.slice(0, 1024)].length);
}
// Cycle 33 (820): CLI par bhi API wali had hai, grapheme ginati,
// sirf spaces/control wala password nahi lagta, extra arg bhi nahi
if (!email || extraArgs.length || !password || pwLen < 8 || pwLen > 128
    || password.trim() === '' || /[\u0000-\u001F\u007F-\u009F\u061C\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/u.test(password) // Cycle 34 (838)
    || !/[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0]/u.test(password)) {
  console.error('Usage: node src/reset-password.js email, then enter the password (8 to 128 characters)');
  process.exit(1);
}
const db = openDb();
const info = db.prepare(
  // Cycle 23 (601): CLI reset par verify token bhi band hota hai
  'UPDATE users SET password_hash = ?, token_version = token_version + 1, reset_token_hash = NULL, reset_expires_at = NULL, verify_token_hash = NULL, verify_expires_at = NULL WHERE email = ?'
).run(hashPassword(password), email.trim().toLowerCase());
if (!info.changes) { console.error('No user found with this email'); process.exit(1); }
console.log('Password changed. Old logins have been signed out.');
