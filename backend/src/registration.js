// Who may create an account on this server (ALLOW_REGISTRATION):
//   0, false, no, off  nobody
//   first              only the very first account, then sign-up closes by itself
//   anything else      everybody
function registrationOpen(db, env = process.env) {
  const mode = String(env.ALLOW_REGISTRATION || '').trim().toLowerCase();
  if (['0', 'false', 'no', 'off'].includes(mode)) return false;
  if (mode === 'first') return !db.prepare('SELECT 1 FROM users LIMIT 1').get();
  return true;
}

module.exports = { registrationOpen };
