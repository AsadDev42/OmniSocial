// Entry point of the Docker image. Hosts mount a disk that belongs to root, so
// the container starts as root, gives the disk to the "node" user, drops root
// for good, and only then starts the server.
const fs = require('node:fs');
const path = require('node:path');

// The host knows its own public address. Anything the owner set wins.
function fillAddress(env) {
  const raw = env.RENDER_EXTERNAL_URL
    || (env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + env.RAILWAY_PUBLIC_DOMAIN : '');
  if (!raw) return '';
  let origin;
  try { origin = new URL(raw); } catch { return ''; }
  if (origin.protocol !== 'https:') return '';
  origin = origin.origin;
  for (const name of ['OMNI_PUBLIC_ORIGIN', 'OMNI_OAUTH_REDIRECT_BASE', 'MEDIA_PUBLIC_BASE_URL']) {
    if (!env[name]) env[name] = origin;
  }
  if (!env.CORS_ORIGINS) env.CORS_ORIGINS = origin + ',https://asaddev42.github.io';
  return origin;
}

function giveTo(target, uid, gid, fsImpl = fs) {
  const info = fsImpl.lstatSync(target);
  // lchown never follows a link out of the data folder.
  if (info.uid !== uid || info.gid !== gid) fsImpl.lchownSync(target, uid, gid);
  if (info.isDirectory()) {
    for (const name of fsImpl.readdirSync(target)) giveTo(path.join(target, name), uid, gid, fsImpl);
  }
}

function dropRoot(env, proc = process, fsImpl = fs) {
  if (typeof proc.getuid !== 'function' || proc.getuid() !== 0) return false;
  const id = 1000; // the "node" user of the official image
  const folders = new Set([path.dirname(env.DATABASE_PATH), env.MEDIA_STORAGE_DIR]);
  for (const folder of folders) {
    fsImpl.mkdirSync(folder, { recursive: true });
    giveTo(folder, id, id, fsImpl);
  }
  proc.setgroups([id]);
  proc.setgid(id);
  proc.setuid(id);
  env.HOME = '/home/node';
  return true;
}

module.exports = { fillAddress, giveTo, dropRoot };

if (require.main === module) {
  fillAddress(process.env);
  dropRoot(process.env);
  require('./server');
}
