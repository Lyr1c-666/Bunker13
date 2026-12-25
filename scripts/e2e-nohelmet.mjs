import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let seq = 0; const pending = new Map();
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } });
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result?.value; }
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const url = 'file:///' + path.join(root, 'dist', 'index.html').replace(/\\/g, '/');
await send('Page.navigate', { url }); await sleep(1200);
await ev("[...document.querySelectorAll('.dossier-pill')].find(b=>b.textContent.includes('雷霆配装'))?.click()");
await sleep(200);
let found = null;
for (let i = 0; i < 12; i++) {
  await ev("document.querySelector('.lever').click()");
  await sleep(300);
  const info = await ev("JSON.stringify({helmet: document.querySelectorAll('.reels-main .item-tile')[1]?.querySelector('.tile-name')?.textContent, armor: document.querySelectorAll('.reels-main .item-tile')[2]?.querySelector('.tile-name')?.textContent, weapon: document.querySelectorAll('.reels-main .item-tile')[0]?.querySelector('.tile-name')?.textContent, code: document.querySelector('.code-box code')?.textContent})");
  console.log('try', i + 1, info);
  const parsed = JSON.parse(info);
  if (parsed.helmet === '未佩戴') { found = parsed; break; }
}
if (found) {
  const encoded = found.code;
  await send('Page.navigate', { url: url + '?c=' + encodeURIComponent(encoded) }); await sleep(900);
  console.log('reimport', await ev("JSON.stringify({helmet: document.querySelectorAll('.reels-main .item-tile')[1]?.querySelector('.tile-name')?.textContent, code: document.querySelector('.code-box code')?.textContent, style: document.querySelector('.result-style-box h3')?.textContent})"));
  const m = await send('Page.getLayoutMetrics'); const s = m.cssContentSize || m.contentSize;
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(s.width), height: Math.ceil(s.height), scale: 1 } });
  fs.writeFileSync(path.join(root, '_preview', 'no-helmet.png'), Buffer.from(r.data, 'base64'));
}
ws.close(); process.exit(0);
