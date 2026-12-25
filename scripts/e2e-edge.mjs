import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const out = path.join(root, '_preview');
fs.mkdirSync(out, { recursive: true });
const port = process.argv[2] || '9333';
const url = process.env.B13_E2E_URL || ('file:///' + path.join(root, 'dist', 'index.html').replace(/\\/g, '/'));
const loadWait = Number(process.env.B13_E2E_WAIT || 1600);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error))); else resolve(msg.result);
  }
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  return res.result?.value;
}
async function shot(name, full = true) {
  let clip;
  if (full) {
    const metrics = await send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize || metrics.contentSize;
    clip = { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 };
  }
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, ...(clip ? { clip } : {}) });
  fs.writeFileSync(path.join(out, name), Buffer.from(res.data, 'base64'));
  console.log('shot', name);
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(loadWait);
console.log('initial', await evaluate("JSON.stringify({title: document.title, stats: [...document.querySelectorAll('.stat-row b')].map(x=>x.textContent), pills: document.querySelectorAll('.dossier-pill').length})"));

// Draw
await evaluate("document.querySelector('.lever').click()");
await sleep(3300);
console.log('result', await evaluate(`JSON.stringify({
  title: document.querySelector('.challenge-title')?.textContent,
  code: document.querySelector('.code-box code')?.textContent,
  style: document.querySelector('.result-style-box h3')?.textContent,
  items: [...document.querySelectorAll('.item-tile .tile-name')].map(x=>x.textContent),
  hidden: !!document.querySelector('.challenge-hidden'),
  penaltyButtons: [...document.querySelectorAll('.settlement-actions button')].map(x=>x.textContent)
})`));
await shot('result-desktop.png');

// Item detail
await evaluate("document.querySelector('.item-tile.is-clickable')?.click()");
await sleep(500);
console.log('detail', await evaluate("JSON.stringify({hasModal: !!document.querySelector('.modal-card'), title: document.querySelector('.modal-head h2')?.textContent, wiki: document.querySelector('.wiki-link')?.href, descLen: document.querySelector('.item-detail-desc p')?.textContent.length})"));
await shot('item-detail-desktop.png');
await evaluate("document.querySelector('.modal-head .icon-btn')?.click()");
await sleep(300);

// Fail settlement
await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('挑战失败'))?.click()");
await sleep(500);
console.log('penalties', await evaluate("JSON.stringify({cards: [...document.querySelectorAll('.penalty-card')].map(c=>c.querySelector('h4')?.textContent), status: document.querySelector('.settlement-copy strong')?.textContent})"));
await shot('penalty-desktop.png');

// Poster
await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('生成海报'))?.click()");
await sleep(900);
console.log('poster', await evaluate("JSON.stringify({hasPoster: !!document.querySelector('.poster'), code: document.querySelector('.poster-code code')?.textContent, items: document.querySelectorAll('.poster-item').length})"));
await shot('poster-modal-desktop.png');

ws.close();
process.exit(0);
