import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const fps = Number(process.env.PROMO_FPS || 30);
const port = Number(process.env.PROMO_CDP_PORT || 9341);
const theme = process.env.PROMO_THEME || 'dark';
const edge = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const profile = path.join(process.env.TEMP || '.', `bunker13-promo-${theme}-render`);
const frameDir = process.env.PROMO_FRAME_DIR
  ? path.resolve(process.env.PROMO_FRAME_DIR)
  : path.join(process.env.TEMP || '.', 'bunker13-promo-frames');
fs.mkdirSync(frameDir, { recursive: true });
const limit = Number(process.env.PROMO_LIMIT || 0);

for (const f of fs.readdirSync(frameDir)) {
  if (/^f\d{5}\.png$/.test(f)) fs.rmSync(path.join(frameDir, f), { force: true });
}

let startedBrowser = false;
try {
  const r = await fetch(`http://127.0.0.1:${port}/json`);
  if (!r.ok) throw new Error('not running');
} catch {
  const proc = spawn(edge, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--remote-debugging-port=${port}`, '--remote-allow-origins=*', `--user-data-dir=${profile}`,
    '--window-size=1920,1080', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    'about:blank',
  ], { detached: true, stdio: 'ignore' });
  proc.unref();
  startedBrowser = true;
  for (let i = 0; i < 50; i++) {
    await new Promise(r => setTimeout(r, 300));
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json`);
      if (r.ok) break;
    } catch {}
  }
}

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page');
if (!page) throw new Error('No page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let seq = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
  }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
const url = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/') + (theme === 'light' ? '?theme=light' : '');
await send('Page.navigate', { url });
for (let i = 0; i < 150; i++) {
  await new Promise(r => setTimeout(r, 200));
  if (await evaluate('!!window.promoReady')) break;
}
console.log('ready', await evaluate('JSON.stringify({ready:document.readyState,title:document.title,duration:window.promoDuration,fps:window.promoFps})'));
const total = limit || Math.round(52.8 * fps);
const startTime = Date.now();
for (let i = 0; i < total; i++) {
  const t = i / fps;
  await evaluate(`window.renderPromo(${t.toFixed(5)}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false, optimizeForSpeed: true });
  fs.writeFileSync(path.join(frameDir, `f${String(i).padStart(5, '0')}.png`), Buffer.from(shot.data, 'base64'));
  if (i % 150 === 0 || i === total - 1) {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`frame ${i + 1}/${total} t=${t.toFixed(2)} elapsed=${elapsed}s`);
  }
}
console.log('frames written to', frameDir);
ws.close();
process.exit(0);
