import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const theme = process.env.PROMO_THEME || 'dark';
const outDir = process.env.PROMO_SNAP_DIR ? path.resolve(process.env.PROMO_SNAP_DIR) : path.join(__dirname, 'snaps');
fs.mkdirSync(outDir, { recursive: true });
const port = Number(process.env.PROMO_CDP_PORT || 9340);
const times = (process.env.PROMO_TIMES || '1.5,3.8,5.8,7.5,10.8,12.6,15.9,18.9,22.6,24.6,30.3,32.5,37.4,41.4,44.4,46.6,49.0').split(',').map(Number);
const edge = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const profile = path.join(process.env.TEMP || '.', `bunker13-promo-${theme}-snap`);

let proc;
try {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  if (!targets.some(t => t.type === 'page')) throw new Error('no page');
} catch {
  proc = spawn(edge, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--remote-debugging-port=${port}`, '--remote-allow-origins=*', `--user-data-dir=${profile}`,
    '--window-size=1920,1080', 'about:blank',
  ], { detached: true, stdio: 'ignore' });
  proc.unref();
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 300));
    try { const r = await fetch(`http://127.0.0.1:${port}/json`); if (r.ok) break; } catch {}
  }
}

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let seq = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
  }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
const url = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/') + (theme === 'light' ? '?theme=light' : '');
await send('Page.navigate', { url });
for (let i = 0; i < 100; i++) {
  await new Promise(r => setTimeout(r, 200));
  if (await ev('!!window.promoReady')) break;
}
console.log('ready', await ev('document.readyState'));
for (const time of times) {
  await ev(`window.renderPromo(${time}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, captureBeyondViewport: false });
  const name = `snap_${String(time).replace('.', '_')}.jpg`;
  fs.writeFileSync(path.join(outDir, name), Buffer.from(shot.data, 'base64'));
  console.log('snap', name);
}
ws.close();
process.exit(0);
