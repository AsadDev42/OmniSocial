import {execFileSync} from "node:child_process";
import {existsSync, readdirSync} from "node:fs";
import {resolve} from "node:path";
import sharp from "sharp";
import "./bundle.mjs";

function cap(...args) {
  execFileSync(process.execPath, ["node_modules/@capacitor/cli/bin/capacitor", ...args], {stdio:"inherit"});
}
for (const platform of ["android","ios"]) {
  if (!existsSync(platform)) cap("add",platform);
}
cap("sync");
const icon = resolve("../icon-512.png");
async function asset(path, size, pad=0) {
  const image = sharp(icon).resize(size-2*pad).flatten({background:"#141415"});
  if (pad) image.extend({top:pad,bottom:pad,left:pad,right:pad,background:"#141415"});
  await image.png().toFile(path);
}
const res = "android/app/src/main/res";
for (const [density,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})) {
  const dir = res+"/mipmap-"+density;
  for (const variant of ["","_round"]) await asset(dir+"/ic_launcher"+variant+".png",size);
  await asset(dir+"/ic_launcher_foreground.png",size*2.25,Math.round(size*.55));
}
const ios = "ios/App/App/Assets.xcassets";
await asset(ios+"/AppIcon.appiconset/AppIcon-512@2x.png",1024);
for (const dir of readdirSync(res).filter(name=>name.startsWith("drawable"))) {
  const file = res+"/"+dir+"/splash.png";
  if (existsSync(file)) await asset(file,1024,384);
}
for (const file of readdirSync(ios+"/Splash.imageset").filter(name=>name.endsWith(".png"))) {
  await asset(ios+"/Splash.imageset/"+file,2732,1066);
}
