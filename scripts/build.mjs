import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json'));
const outfile = process.argv[2] || 'dist/Glaze-Cards.js';

await build({
  entryPoints: ['src/index.js'],
  outfile,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
  loader: { '.woff2': 'dataurl' },
  define: { __VERSION__: JSON.stringify(version) },
  banner: { js: `/* Glaze Cards ${version} | https://github.com/memphisraynz/Glaze-Cards */` },
});
console.log(outfile, version, readFileSync(outfile).length, 'bytes');
