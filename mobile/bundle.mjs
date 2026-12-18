// Package only the release shell. Never copy the repo, env files or server source.
import {readFileSync, mkdirSync, copyFileSync, writeFileSync, mkdtempSync, renameSync, existsSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const shell = readFileSync("../sw.js","utf8");
const work = mkdtempSync("www-stage-");
const assets = new Set(["./sw.js","./apple-touch-icon.png"]);
for (const name of ["SHELL","WEBSITE_PROOF"]) {
  const body = shell.split("const "+name+" = [")[1].split("];")[0];
  for (const [,file] of body.matchAll(/"([^"]+)"/g)) assets.add(file);
}
for (const file of assets) {
  if (file.includes("..") || !/^\.\/[\w./-]+\.(css|js|png|webp|ico|html|woff2|svg|webmanifest)$/.test(file) ||
      (file.startsWith("./backend/") && !file.startsWith("./backend/vendor/"))) throw Error(file);
  mkdirSync(dirname(join(work,file)), {recursive:true});
  copyFileSync(join("..",file),join(work,file));
}
const index = readFileSync(join(work,"index.html"),"utf8");
for (const [,src] of index.matchAll(/<script[^>]*src="([^"]+)"/g)) {
  if (!assets.has("./"+src)) throw Error("Missing script "+src);
}
writeFileSync(join(work,"index.html"),index.replace("<html ", '<html data-native="true" '));
if (existsSync("www")) renameSync("www",work+"-previous");
renameSync(work,"www");
console.log(assets.size+" shell assets staged");
