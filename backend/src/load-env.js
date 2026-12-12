// Cycle 12 (327): .env sirf server parhta tha. MCP, reset-password
// aur rotate-keys CLI usay parhtay hi nahi thay, is liye .env mein
// likha DATABASE_PATH / OMNI_USER_ID un par lagta hi nahi tha aur
// wo default database/user par chalay jatay thay. Ab teeno yehi
// loader istemal karte hain. Pehle se set env (shell/mcp.json)
// hamesha jeet-ta hai, .env usay nahi badalti.
const fs = require('fs');
const path = require('path');

function loadEnv(envFile) {
  const file = envFile || path.join(__dirname, '..', '.env');
  if (!fs.existsSync(file)) return false;
  for (const rawLine of fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split('\n')) { // Cycle 16 (448)
    const line = rawLine.replace(/\r$/, '');
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/); // Cycle 18 (498): chhoti harf wali key bhi chalti hai
    if (!m) continue;
    // Cycle 17 (461): shell wali value hamesha jeet-ti hai, lekin .env mein
    // wahi key do dafa ho to aakhri wali lagti hai (pehli par atka nahi rehta)
    if (Object.prototype.hasOwnProperty.call(process.env, m[1])
        && !loadEnv._fromFile.has(m[1])) continue;
    let value = m[2];
    // Cycle 17 (461): baghair quote wali value ke akhir mein ' # comment'
    // value ka hisa nahi hai
    if (!/^["']/.test(value)) value = value.replace(/\s+#.*$/, '').trim();
    // Cycle 18 (498): quote wali value ke baad ' # comment' ho to
    // quote bhi utarta hai aur comment bhi alag hota hai
    const quoted = value.match(/^"([^"]*)"\s*(?:#.*)?$/) || value.match(/^'([^']*)'\s*(?:#.*)?$/);
    if (quoted) value = quoted[1];
    // Cycle 20 (546): "abc"junk jaisi value quote samait secret nahi
    // banti, sirf asal quoted hisa lagta hai
    else {
      const partial = value.match(/^"([^"]*)"/) || value.match(/^'([^']*)'/);
      if (partial) value = partial[1];
    }
    process.env[m[1]] = value;
    loadEnv._fromFile.add(m[1]);
  }
  return true;
}
loadEnv._fromFile = new Set();

module.exports = { loadEnv };
