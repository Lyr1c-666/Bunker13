import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dl = path.join(root, '_preview', 'downloads');
fs.mkdirSync(dl, { recursive: true });
for (const f of fs.readdirSync(dl)) fs.rmSync(path.join(dl, f), { force: true });
const url = 'file:///' + path.join(root, 'dist', 'index.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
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
try { await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl }); } catch (e) { console.log('Page.setDownloadBehavior failed', e.message); }
await send('Page.navigate', { url }); await sleep(1500);
await ev("document.querySelector('.lever').click()"); await sleep(3200);
await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('生成海报'))?.click()"); await sleep(900);
console.log('poster', await ev("JSON.stringify({hasPoster: !!document.querySelector('.poster'), imgsDone: [...document.querySelectorAll('.poster img')].map(i=>i.complete)})"));
await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('保存 PNG'))?.click()");
await sleep(3500);
console.log('downloads', fs.readdirSync(dl).map(f => `${f} (${fs.statSync(path.join(dl,f)).size})`));
ws.close(); process.exit(0);
