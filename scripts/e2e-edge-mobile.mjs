import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const out = path.join(root, '_preview');
fs.mkdirSync(out, { recursive: true });
const port = process.argv[2] || '9333';
const url = 'file:///' + path.join(root, 'dist', 'index.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } });
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result?.value; }
async function shot(name) { const m = await send('Page.getLayoutMetrics'); const s = m.cssContentSize || m.contentSize; const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(s.width), height: Math.ceil(s.height), scale: 1 } }); fs.writeFileSync(path.join(out, name), Buffer.from(r.data, 'base64')); console.log('shot', name); }

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true });
await send('Page.navigate', { url }); await sleep(1600);
await shot('mobile-home.png');

// pick 雷霆配装 and draw
console.log('thunder pill', await ev("[...document.querySelectorAll('.dossier-pill')].find(b=>b.textContent.includes('雷霆配装'))?.click(); 'clicked'"));
await sleep(250);
console.log('selected', await ev("document.querySelector('.dossier-info-name')?.textContent"));
await ev("document.querySelector('.lever').click()");
await sleep(3200);
console.log('thunder result', await ev(`JSON.stringify({
  style: document.querySelector('.result-style-box h3')?.textContent,
  mode: document.querySelector('.section-note')?.textContent,
  names: [...document.querySelectorAll('.item-tile .tile-name')].map(x=>x.textContent),
  tags: [...document.querySelectorAll('.reels-main .item-tile .tile-tags')].map(x=>x.textContent),
  code: document.querySelector('.code-box code')?.textContent
})`));
await shot('mobile-result-thunder.png');

// Import flow: grab code, reload, paste into import modal
const code = await ev("document.querySelector('.code-box code')?.textContent");
await send('Page.navigate', { url }); await sleep(1300);
await ev("document.querySelector('.top-actions .btn')?.click()");
await sleep(300);
await ev(`(() => { const ta = document.querySelector('#import-code'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(ta, ${JSON.stringify(code)}); ta.dispatchEvent(new Event('input', { bubbles: true })); return ta.value; })()`);
await sleep(200);
console.log('before import submit', await ev("document.querySelector('.import-form button[type=submit]')?.disabled"));
await ev("document.querySelector('.import-form button[type=submit]')?.click()");
await sleep(500);
console.log('imported', await ev("JSON.stringify({style: document.querySelector('.result-style-box h3')?.textContent, code: document.querySelector('.code-box code')?.textContent, modal: !!document.querySelector('.modal-card')})"));
await shot('mobile-imported.png');

ws.close(); process.exit(0);
