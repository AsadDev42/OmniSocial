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
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split('\n'); // Cycle 16 (448)
  for (let li = 0; li < lines.length; li++) {
    let line = lines[li].replace(/\r$/, '');
    // Cycle 33 (824): double-quote wali value kai lines par ho
    // (maslan private key) to poori value aik hai, pehli line par
    // kat kar adhoora secret nahi banta
    // Cycle 34 (848): single-quote wali kai lines ki value bhi poori hai
    const openQuote = line.match(/^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(["'])/);
    if (openQuote) {
      const q = openQuote[1];
      const rest = line.slice(openQuote[0].length);
      // Cycle 35 (859): "abc\\" mein band quote asal hai, peeche
      // wala backslash khud escaped hai, agli line nahi nigalti
      const closed = q === '"' ? /(?<!\\)(?:\\\\)*"/.test(rest) : rest.includes("'");
      while (!closed && li + 1 < lines.length) {
        li++;
        const nextLine = lines[li].replace(/\r$/, '');
        line += '\n' + nextLine;
        if (q === '"' ? /(?<!\\)(?:\\\\)*"\s*(?:#.*)?$/.test(nextLine) /* Cycle 35 (859) */
          : /'\s*(?:#.*)?$/.test(nextLine)) break;
      }
    }
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/s); // Cycle 33 (824) multiline // Cycle 18 (498): chhoti harf wali key bhi chalti hai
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
    const quoted = value.match(/^"((?:\\.|[^"\\])*)"\s*(?:#.*)?$/s) || value.match(/^'([^']*)'\s*(?:#.*)?$/s); // Cycle 34 (848)
    if (quoted) {
      value = quoted[1];
      // Cycle 33 (824): double-quote mein \n, \r, \t, \" aur \\
      // asal harf bantay hain (dotenv wala usool). Single-quote
      // wali value waisi hi rehti hai.
      if (m[2].startsWith('"')) {
        value = value.replace(/\\(n|r|t|"|\\)/g,
          (all, c) => ({ n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' }[c]));
      }
    }
    // Cycle 20 (546): "abc"junk jaisi value quote samait secret nahi
    // banti, sirf asal quoted hisa lagta hai
    else {
      const partial = value.match(/^"((?:\\.|[^"\\])*)"/s) || value.match(/^'([^']*)'/s); // Cycle 34 (848)
      if (partial) {
        value = partial[1];
        // Scan fix: "abc\n"junk wali value mein bhi \n asal newline
        // hai, jaisay saaf quoted value mein hota hai. Pehle junk
        // wali shakl mein backslash-n waisa hi secret ban jata tha.
        if (value !== undefined && m[2].startsWith('"')) {
          value = value.replace(/\\(n|r|t|"|\\)/g,
            (all, c) => ({ n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' }[c]));
        }
      }
    }
    process.env[m[1]] = value;
    loadEnv._fromFile.add(m[1]);
  }
  return true;
}
loadEnv._fromFile = new Set();

module.exports = { loadEnv };
