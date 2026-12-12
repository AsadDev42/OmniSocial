#!/usr/bin/env node
// Password bhool jao to server par chalao (email service lagi nahi hai):
//   node src/reset-password.js user@email.com 'naya-password'
// Puranay saaray login token bhi band ho jatay hain.
const { openDb } = require('./db');
const { hashPassword } = require('./auth');
const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8 || password.length > 128) {
  console.error('Istemaal: node src/reset-password.js email naya-password (8 se 128 characters, login bhi itna hi leta hai)');
  process.exit(1);
}
const db = openDb();
const info = db.prepare(
  'UPDATE users SET password_hash = ?, token_version = token_version + 1, reset_token_hash = NULL, reset_expires_at = NULL WHERE email = ?'
).run(hashPassword(password), email.trim().toLowerCase());
if (!info.changes) { console.error('Ye email wala user nahi mila'); process.exit(1); }
console.log('Password badal gaya, puranay login band ho gaye.');
