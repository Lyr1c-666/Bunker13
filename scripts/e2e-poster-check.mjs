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
const logs = [];
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result?.value; }
await send('Page.enable'); await send('Runtime.enable');
const url = 'file:///' + path.join(root, 'dist', 'index.html').replace(/\\/g, '/');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url }); await sleep(1500);
await ev("document.querySelector('.lever').click()"); await sleep(3200);
await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('生成海报'))?.click()"); await sleep(900);
console.log('modal state', await ev("JSON.stringify({poster: !!document.querySelector('.poster'), err: document.querySelector('.form-error')?.textContent || null})"));
await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('保存 PNG'))?.click()");
await sleep(4000);
console.log('after save', await ev("JSON.stringify({err: document.querySelector('.form-error')?.textContent || null, toast: document.querySelector('.toast')?.textContent || null, buttons: [...document.querySelectorAll('.poster-toolbar button')].map(b=>b.textContent)})"));
console.log('logs', logs.slice(-20));
ws.close(); process.exit(0);
