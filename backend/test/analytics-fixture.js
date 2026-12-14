// Used only for synthetic provider tests with a test-issued session.
function bindAnalyticsFixture(db, token) {
  const { sub } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  db.prepare("UPDATE users SET email_verified_at = datetime('now') WHERE id = ?").run(sub);
  process.env.ANALYTICS_OWNER_USER_ID = String(sub);
}
module.exports = { bindAnalyticsFixture };
