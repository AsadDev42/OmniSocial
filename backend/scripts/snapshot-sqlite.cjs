#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { MIGRATIONS, normalizeHandle, normalizeSearchText } = require('../src/db');

function schemaVersion(db) {
  const { user_version: v } = db.prepare('PRAGMA user_version').get();
  const tables = db.prepare("SELECT COUNT(*) n FROM sqlite_schema WHERE type='table' AND name IN ('users','posts')").get().n;
  if (tables !== 2 || !Number.isInteger(v) || v < 1 || v > MIGRATIONS.length) {
    throw new Error('Choose a supported OmniSocial SQLite database.');
  }
  return v;
}

function snapshot(source, output) {
  if (!source || !output || source === ':memory:') {
    throw new Error('Provide --source and --out as explicit filesystem paths.');
  }
  const input = fs.realpathSync(source);
  if (!fs.statSync(input).isFile()) throw new Error('Source must be an existing SQLite file.');
  const target = path.resolve(output), parent = fs.realpathSync(path.dirname(target));
  const dest = path.join(parent, path.basename(target));
  try {
    fs.lstatSync(dest);
    throw new Error('Destination already exists. Choose a new path.');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const staging = fs.mkdtempSync(path.join(parent, '.omni-snapshot-'));
  const temporary = path.join(staging, 'snapshot.sqlite');
  let src, copy;
  try {
    src = new DatabaseSync(input, {readOnly: true, allowExtension: false});
    src.function('omni_norm', {deterministic: true}, normalizeHandle);
    src.function('omni_search', {deterministic: true}, normalizeSearchText);
    src.exec('PRAGMA busy_timeout=5000');
    const version = schemaVersion(src);
    src.prepare('VACUUM INTO ?').run(temporary);
    src.close();
    src = undefined;
    copy = new DatabaseSync(temporary, {readOnly: true, allowExtension: false});
    copy.function('omni_norm', {deterministic: true}, normalizeHandle);
    copy.function('omni_search', {deterministic: true}, normalizeSearchText);
    const checked = copy.prepare('PRAGMA quick_check').all();
    if (schemaVersion(copy) !== version || checked.length !== 1 || checked[0].quick_check !== 'ok') {
      throw new Error('The snapshot did not pass schema and integrity checks. Nothing was published.');
    }
    copy.close();
    copy = undefined;
    fs.chmodSync(temporary, 0o600);
    const fd = fs.openSync(temporary, 'r+');
    try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    // Do not replace even a link that appeared after initial validation.
    fs.linkSync(temporary, dest);
    return {version, bytes: fs.statSync(dest).size};
  } finally {
    try { copy?.close(); } finally {
      try { src?.close(); } finally { fs.rmSync(staging, {recursive: true, force: true}); }
    }
  }
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const flags = new Map();
    for (let i = 0; i < args.length; i+=2) {
      const [flag, value] = args.slice(i, i+2);
      if (!['--source', '--out'].includes(flag) || flags.has(flag) || !value || value.startsWith('--')) {
        throw new Error('Usage: node scripts/snapshot-sqlite.cjs --source <existing-file> --out <new-file>');
      }
      flags.set(flag, value);
    }
    const result = snapshot(flags.get('--source'), flags.get('--out'));
    console.log(`Verified SQLite snapshot: schema ${result.version}, ${result.bytes} bytes.`);
  } catch (error) {
    console.error('Snapshot failed: '+error.message);
    process.exitCode = 1;
  }
}
module.exports = { snapshot };
