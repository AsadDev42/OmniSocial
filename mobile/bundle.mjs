// Package only the release shell. Never copy the repo, env files or server source.
import {readFileSync, mkdirSync, copyFileSync, writeFileSync, mkdtempSync, renameSync, existsSync, rmSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const shell = readFileSync("../sw.js","utf8");
const work = mkdtempSync("www-stage-");
const assets = new Set([
  "./sw.js",
  "./apple-touch-icon.png",
  "./favicon.ico",
  "./favicon-32x32.png",
  "./version.json",
  "./brand/omnisocial.svg",
  "./brand/omnisocial-dark.svg",
]);
for (const name of ["SHELL","WEBSITE_PROOF"]) {
  const marker = "const "+name+" = [";
  if (!shell.includes(marker)) continue;
  const body = shell.split(marker)[1].split("];")[0];
  for (const [,file] of body.matchAll(/"([^"]+)"/g)) assets.add(file);
}
for (const file of assets) {
  if (file.includes("..") || !/^\.\/[\w./-]+\.(css|js|json|png|webp|ico|html|woff2|svg|webmanifest)$/.test(file) ||
      (file.startsWith("./backend/") && !file.startsWith("./backend/vendor/"))) throw Error(file);
  mkdirSync(dirname(join(work,file)), {recursive:true});
  copyFileSync(join("..",file),join(work,file));
}
const index = readFileSync(join(work,"index.html"),"utf8");
for (const [,src] of index.matchAll(/<script[^>]*src="([^"]+)"/g)) {
  const clean = src.split("?")[0];
  if (!assets.has("./"+clean)) throw Error("Missing script "+src);
}
for (const [,href] of index.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) {
  const clean = href.split("?")[0];
  if (!assets.has("./"+clean)) throw Error("Missing stylesheet "+href);
}
writeFileSync(join(work,"index.html"),index.replace("<html ", '<html data-native="true" '));
const prev = work+"-previous";
if (existsSync("www")) renameSync("www", prev);
renameSync(work,"www");
if (existsSync(prev)) rmSync(prev, {recursive:true, force:true});
console.log(assets.size+" shell assets staged");
