import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const outFile = path.join(root, 'website', 'three-stage.js');
const licenseSrc = path.join(here, 'node_modules', 'three', 'LICENSE');
const licenseDst = path.join(root, 'vendor', 'three', 'LICENSE');

await esbuild.build({
  entryPoints: [path.join(here, 'src', 'index.js')],
  outfile: outFile,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  legalComments: 'none',
  banner: {
    js: '/* OmniSocial 3D Website Stage — Built locally with Three.js (MIT, see ../vendor/three/LICENSE). Zero external runtime requests. */',
  },
});

if (fs.existsSync(licenseSrc)) {
  fs.mkdirSync(path.dirname(licenseDst), { recursive: true });
  fs.copyFileSync(licenseSrc, licenseDst);
}

const bytes = fs.statSync(outFile).size;
console.log(`Built ${path.relative(root, outFile)} (${(bytes / 1024).toFixed(1)} KB) and synced vendor/three/LICENSE`);
