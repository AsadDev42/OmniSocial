/* Lists the texts on the screens that are too long to read at a glance.
     node --expose-internals scripts/long-texts.cjs [words]
   It reads index.html and every script it loads, with the JavaScript parser that comes with Node.
   Prints JSON: { pages: [{words, where, text}], questions: [{words, ask, where, text}] }, longest first. */
"use strict";
const fs = require("fs"), path = require("path");
const acorn = require("internal/deps/acorn/acorn/dist/acorn");
const walk = require("internal/deps/acorn/acorn-walk/dist/walk");
const ROOT = path.join(__dirname, ".."), MIN = Number(process.argv[2]) || 1;
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const INLINE = /<\/?(?:b|strong|em|i|a|span|code)\b[^>]*>/g;
const words = t => t.split(/\s+/).filter(w => /[a-z0-9{]/i.test(w)).length;
const say = t => t.replace(/\s+/g, " ").trim();

/* The text an expression makes. A value that is only known later counts as one word: {}. Of two answers the longer one counts when `all` is set. */
function flat(n, all) {
  if (!n) return "";
  if (n.type === "Literal") return typeof n.value === "string" ? n.value : "{}";
  if (n.type === "TemplateLiteral") return n.quasis.map((q, i) => (q.value.cooked || "") + (i < n.expressions.length ? inner(n.expressions[i], all) : "")).join("");
  if (n.type === "BinaryExpression" && n.operator === "+") return flat(n.left, all) + flat(n.right, all);
  if (all && n.type === "ConditionalExpression") { const a = flat(n.consequent, all), b = flat(n.alternate, all); return words(a) >= words(b) ? a : b; }
  return "{}";
}
/* Inside a template: other templates and choices are read on their own, so here they leave a gap. */
const inner = (e, all) => all ? flat(e, all) : /^(ConditionalExpression|TemplateLiteral|BinaryExpression)$/.test(e.type) ? "" : "{}";

const pages = [], questions = [];
const add = (where, text) => {
  for (const part of text.replace(INLINE, "").split(/<[^>]*>/)) {
    const t = say(part), n = words(t);
    if (n >= MIN && /[a-z] [a-z]/i.test(t) && !/[;{}]\s*[a-z-]+:|=>|\bvar\(--/.test(t)) pages.push({ words: n, where, text: t });
  }
};

const html = read("index.html");
for (const [, file] of html.matchAll(/<script src="([^"?]+)/g)) {
  if (file.startsWith("vendor")) continue;
  const src = read(file), seen = new Set();
  const text = (n, up) => {
    let top = n;
    for (let i = up.length - 2; i >= 0 && up[i].type === "BinaryExpression" && up[i].operator === "+"; i--) top = up[i];
    if (seen.has(top.start)) return;
    seen.add(top.start);
    add(file + ":" + top.loc.start.line, flat(top));
  };
  walk.ancestor(acorn.parse(src, { ecmaVersion: "latest", locations: true }), {
    Literal: (n, _, up) => text(n, up || _),
    TemplateLiteral: (n, _, up) => text(n, up || _),
    CallExpression(n) {
      if (!/(^|\.)ask(Confirm|Prompt)$/.test(src.slice(n.callee.start, n.callee.end)) || !n.arguments[0]) return;
      const t = say(flat(n.arguments[0], true));
      questions.push({ words: words(t), ask: words(t.split("?")[0]), where: file + ":" + n.loc.start.line, text: t });
    }
  });
}
const shown = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "").replace(INLINE, "");
for (const part of shown.split(/<[^>]*>/)) add("index.html", part);

const longest = (a, b) => b.words - a.words;
process.stdout.write(JSON.stringify({ pages: pages.sort(longest), questions: questions.sort(longest) }));
