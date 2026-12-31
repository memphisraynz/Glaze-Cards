/* Opens each test page in a private headless Chrome and reads the result from its title.
   node test/run.mjs [page name]   CARD=path/to/other.js tests a different build. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RUNS = [
  ['home-card', 393, 800],
  ['home-card', 393, 700],
  ['home-card-wide', 1000, 800],
  ['home-card-wide', 1414, 800],
  ['home-card-wide', 1900, 1000],
  ['rooms', 1470, 900],
  ['people', 393, 800],
  ['cameras', 393, 800],
  ['cameras', 360, 640],
  ['cameras', 740, 360],
  ['cameras', 915, 412],
  ['cameras', 1470, 800],
  ['weather', 393, 850],
  ['weather', 393, 850, '#light'],
  ['weather', 1470, 900],
].filter(([page]) => !process.argv[2] || page === process.argv[2]);

const chrome =
  process.env.CHROME ||
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(
    fs.existsSync,
  );
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = path.resolve(`test/.tmp/${process.pid}`);
const url = (f) => pathToFileURL(path.resolve(f)).href;
const { config, states } = JSON.parse(fs.readFileSync('test/fixtures/home.json'));

fs.mkdirSync(tmp, { recursive: true });
for (const page of new Set(RUNS.map((r) => r[0])))
  fs.writeFileSync(
    `${tmp}/${page}.html`,
    `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${url('node_modules/@mdi/font/css/materialdesignicons.css')}">
<style>body{margin:0;background:${page === 'weather' ? '#fff' : '#888'}}.w{position:absolute;top:0;width:393px}.w>header{height:56px}</style>
<body><script>
const ICONS = new Set(${JSON.stringify([...fs.readFileSync('node_modules/@mdi/font/css/materialdesignicons.css', 'utf8').matchAll(/\.mdi-([\w-]+)::before/g)].map((m) => m[1]))});
const GLYPH = ${JSON.stringify(Object.fromEntries([...fs.readFileSync('node_modules/@mdi/font/css/materialdesignicons.css', 'utf8').matchAll(/\.mdi-([\w-]+)::before\s*{\s*content:\s*"\\([0-9A-F]+)"/g)].map((m) => [m[1], m[2]])))};
customElements.define('ha-icon', class extends HTMLElement {
  connectedCallback() {
    const name = this.getAttribute('icon').slice(4), g = document.createElement('span');
    if (!ICONS.has(name)) (window.bad = window.bad || []).push(name);
    g.style.cssText = 'font:normal var(--mdc-icon-size,23px)/1 "Material Design Icons"';
    g.textContent = GLYPH[name] ? String.fromCodePoint(parseInt(GLYPH[name], 16)) : '?';
    this.replaceChildren(g);
  }
});
const CFG = ${JSON.stringify(config)}, ST = ${JSON.stringify(states)};
</script>
<script src="${url('test/fixtures/weather.js')}"></script>
<script src="${url(process.env.CARD || 'dist/Glaze-Cards.js')}"></script>
<script src="${url('test/helpers.js')}"></script>
<script src="${url(`test/pages/${page}.js`)}"></script>`,
  );

async function run([page, width, height, hash = '']) {
  const dir = fs.mkdtempSync(`${os.tmpdir()}/glaze-`);
  const child = spawn(
    chrome,
    [
      '--headless=new',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
      '--allow-file-access-from-files',
      ...(process.env.CI ? ['--no-sandbox'] : []),
      '--remote-debugging-port=0',
      `--user-data-dir=${dir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const errors = [];
  let title = '';
  try {
    let port, tab;
    for (let i = 0; i < 80 && !tab; i++, await sleep(150)) {
      try {
        port = fs.readFileSync(`${dir}/DevToolsActivePort`, 'utf8').split('\n')[0];
        tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
      } catch {
        /* still starting */
      }
    }
    if (!tab) throw new Error('Chrome did not start');
    const ws = new WebSocket(tab.webSocketDebuggerUrl),
      waiting = {};
    let id = 0;
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = ({ data }) => {
      const d = JSON.parse(data);
      if (d.id) waiting[d.id]?.(d.result || d);
      else if (d.method === 'Runtime.exceptionThrown')
        errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
    };
    const send = (method, params = {}) =>
      new Promise((r, fail) => {
        // Chrome can drop a reply while a page loads; without a limit the run would wait forever
        const n = ++id,
          t = setTimeout(() => fail(new Error(`no reply to ${method}`)), 10000);
        waiting[n] = (x) => {
          clearTimeout(t);
          r(x);
        };
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `${url(`${tmp}/${page}.html`)}${hash}` });
    for (let i = 0; i < 220 && !title.startsWith('T:'); i++, await sleep(200))
      title = (await send('Runtime.evaluate', { expression: 'document.title' }).catch(() => ({}))).result?.value || '';
    ws.close();
  } catch (e) {
    errors.push(String(e));
  } finally {
    child.kill('SIGKILL');
    await sleep(300);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
  const lines = title.startsWith('T:') ? title.slice(2).split(' | ') : ['FAIL timed out'];
  const bad = lines.filter((l) => /^(FAIL|ERR)/.test(l)).concat(errors);
  console.log(
    `${bad.length ? '✗' : '✓'} ${page} ${width}x${height}${hash}  ${lines.filter((l) => /^ok /.test(l)).length} ok`,
  );
  for (const b of bad) console.log('    ' + b);
  return bad.length;
}

const queue = [...RUNS];
let failed = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const bad = await run(queue.shift());
      failed += bad; // not `failed += await …`, which loses counts when runs overlap
    }
  }),
);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} problem(s)` : 'All passed');
process.exit(failed ? 1 : 0);
