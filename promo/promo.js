/* Bunker 13 promo reel — deterministic motion timeline.
   All motion is driven by renderPromo(t), so Chromium can capture exact frames. */

const DURATION = 52.8;
let t = 0;
const LIGHT = new URLSearchParams(window.location.search).get('theme') === 'light';
if (LIGHT) document.documentElement.classList.add('theme-light');
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeIn = (x) => Math.pow(clamp(x), 3);

const KIT = [
  { slot: '主武器', name: '590A1', type: '霰弹枪', id: '5e870397991fd70db46995c8', alts: ['5e870397991fd70db46995c8', '5b0bbe4e5acfc40dc528a72d', '5447a9cd4bdc2dbd208b4567', '606dae0ab0e443224b421bb7', '628a60ae6b1d481ff772e9c8', '689166b6c2d6fa42e7044756'] },
  { slot: '头盔', name: 'ACHHC', type: '头盔', id: '69c26fa8add25b3623091e89', alts: ['69c26fa8add25b3623091e89', '5b40e3f35acfc40016388218', '5c0d2727d174af02a012cf58', '5e00c1ad86f774747333222c'] },
  { slot: '防弹衣', name: 'PLATEminus V2', type: '防弹衣', id: '6a7d896ea38adecfcb0c6cbd', alts: ['6a7d896ea38adecfcb0c6cbd', '64abd93857958b4249003418', '5648a7494bdc2d9d488b4583', '62a09d79de7ac81993580530'] },
  { slot: '胸挂', name: 'Thunderbolt', type: '胸挂', id: '6a565aede592c037e10a3c16', alts: ['6a565aede592c037e10a3c16', '5f5f41f56760b4138443b352', '603648ff5a45383c122086ac', '628baf0b967de16aab5a4f36', '5b44c8ea86f7742d1627baf1'] },
  { slot: '副武器', name: 'CR 200DS', type: '左轮手枪', id: '624c2e8614da335f1e034d8c', alts: ['624c2e8614da335f1e034d8c', '5d3eb3b0a4b93615055e84d2', '59f98b4986f7746f546d2cef', '6193a720f8ee7e52e42109ed', '571a12c42459771f627b58a0'] },
  { slot: '背包', name: 'Blackjack 50', type: '背包', id: '5c0e774286f77468413cc5b2', alts: ['5c0e774286f77468413cc5b2', '618bb76513f5097c8d5aa2d5', '545cdae64bdc2d39198b4568', '5ca20d5986f774331e7c9602'] },
  { slot: '耳机', name: 'TEP-300', type: '耳机', id: '68bf405779c8186398099017', alts: ['68bf405779c8186398099017', '66b5f6985891c84aab75ca76', '5e4d34ca86f774264f758330', '6033fa48ffd42c541047f728'] },
];

const DOSSIERS = [
  { name: '轻装侦察', en: 'LIGHT RECON', brief: '能跑就不站，能藏就不打。', accent: '#b5d25c' },
  { name: '重装突击', en: 'BREACHER', brief: '门后有什么，撞开才知道。', accent: '#f2a33a' },
  { name: '精确射手', en: 'MARKSMAN', brief: '一枪的事，别浪费一匣。', accent: '#d8b36a' },
  { name: '霰弹清场', en: 'SHOTGUNNER', brief: '五米之内，众生平等。', accent: '#e0774f' },
  { name: '近战突击', en: 'CLOSE QUARTERS', brief: '把距离缩短到只剩一个门框。', accent: '#f26b4e' },
  { name: '钢铁堡垒', en: 'FORTRESS', brief: '站着不动，让他们打。', accent: '#9d9c91' },
  { name: '经济局', en: 'BUDGET RUN', brief: '能活着回来就是赚。', accent: '#8fa37b' },
  { name: '豪华行动', en: 'LUXURY OP', brief: '全身上下，都是移动的卢布。', accent: '#f5c451' },
  { name: '拾荒者', en: 'SCAV LIFE', brief: '穷有穷的打法。', accent: '#c08d54' },
  { name: '夜战潜行', en: 'NIGHT OPS', brief: '灯关了，耳朵就是眼睛。', accent: '#6d92c9' },
  { name: '老兵', en: 'VETERAN', brief: '不追新潮，只信手上的步枪。', accent: '#b08f62' },
  { name: '实验部队', en: 'EXPERIMENTAL', brief: '数据和战损，总得有一个好看。', accent: '#62c4b7' },
  { name: '火力压制', en: 'SUPPRESSION', brief: '把对面按在掩体后面，别抬头。', accent: '#e5a64a' },
  { name: '白给勇士', en: 'YOLO', brief: '反正都要白给，不如白给得漂亮。', accent: '#e6604b' },
  { name: '潜行猎手', en: 'GHOST', brief: '你听见他们的时候，已经晚了。', accent: '#9aa7b5' },
  { name: '收藏家', en: 'COLLECTOR', brief: '贵的不是装备，是摆出来的那股味。', accent: '#d7b36a' },
  { name: '雷霆配装', en: 'THUNDER LOADOUT', brief: '贵枪配穷甲，节目效果拉满。', accent: '#ff8a4c' },
];

const imgPath = (id) => `./assets/items/${id}.webp`;

/* ---------- build reel tiles ---------- */
const reelEls = [];
const reelsRoot = $('#reels');
KIT.forEach((item, i) => {
  const el = document.createElement('div');
  el.className = 'reel';
  el.innerHTML = `
    <div class="reel-top"><span>${item.slot}</span><i></i></div>
    <div class="reel-art"><img alt=""></div>
    <div class="reel-name">${item.name}</div>
    <div class="reel-type">${item.type}</div>`;
  reelsRoot.appendChild(el);
  reelEls.push({ el, img: el.querySelector('img'), name: el.querySelector('.reel-name'), type: el.querySelector('.reel-type'), alts: item.alts, final: item.id, i });
});
const brandTile = document.createElement('div');
brandTile.className = 'reel brand-tile';
brandTile.innerHTML = '<div class="bt-mark">13</div><div class="bt-sub">BUNKER<br>ROULETTE</div>';
reelsRoot.appendChild(brandTile);

/* ---------- build mini poster items ---------- */
const mpRoot = $('#mpItems');
KIT.forEach((item) => {
  const el = document.createElement('div');
  el.className = 'mp-item';
  el.innerHTML = `<img src="${imgPath(item.id)}" alt=""><span>${item.name}</span>`;
  mpRoot.appendChild(el);
});

/* ---------- build dossier wall ---------- */
const wall = $('#dossierWall');
DOSSIERS.forEach((d, i) => {
  const el = document.createElement('div');
  el.className = 'dossier-card';
  el.style.setProperty('--accent', d.accent);
  el.innerHTML = `
    <div class="dc-top"><span>${String(i + 1).padStart(2, '0')} / DOSSIER</span><i></i></div>
    <div class="dc-name">${d.name}</div>
    <div class="dc-sub">${d.en} / ${d.brief}</div>`;
  wall.appendChild(el);
});
const wallCards = [...wall.children];

/* ---------- preload ---------- */
const preloadIds = new Set();
KIT.forEach((item) => { item.alts.forEach((id) => preloadIds.add(id)); preloadIds.add(item.id); });
['5e870397991fd70db46995c8', '69c26fa8add25b3623091e89', '6a7d896ea38adecfcb0c6cbd', '5c0e774286f77468413cc5b2'].forEach((id) => preloadIds.add(id));
const preloadUrls = [...preloadIds].map(imgPath);
preloadUrls.push('./assets/favicon.svg', './assets/noise.png');

/* ---------- starfield ---------- */
const canvas = $('#starfield');
const ctx = canvas.getContext('2d');
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(1313);
const STARS = Array.from({ length: 210 }, () => ({
  x: rnd() * 1920,
  y: rnd() * 1080,
  r: 0.45 + Math.pow(rnd(), 2) * 1.9,
  a: 0.12 + rnd() * 0.62,
  tw: 0.35 + rnd() * 1.8,
  ph: rnd() * Math.PI * 2,
  vx: -0.7 + rnd() * 1.4,
  vy: -0.25 + rnd() * 0.5,
  c: rnd() > 0.78 ? '#9bc9b7' : (rnd() > 0.55 ? '#ffdc9b' : '#d8c9aa'),
}));

function drawStars(t) {
  ctx.clearRect(0, 0, 1920, 1080);
  if (LIGHT) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const s of STARS) {
    const x = ((s.x + s.vx * t) % 1920 + 1920) % 1920;
    const y = ((s.y + s.vy * t) % 1080 + 1080) % 1080;
    const a = s.a * (0.55 + 0.45 * Math.sin(t * s.tw + s.ph));
    if (a <= 0.01) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- helpers ---------- */
function appear(el, start, dur = 0.8, y = 28, outStart = null, outDur = 0.3) {
  const p = clamp((t - start) / dur);
  const e = easeOut(p);
  let opacity = e;
  if (outStart != null) opacity *= 1 - easeInOut(clamp((t - outStart) / outDur));
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translateY(${((1 - e) * y).toFixed(2)}px)`;
  return e;
}
function cardReveal(el, start, base, y = 70, outStart = null, outDur = 0.35, extraY = 0) {
  const p = clamp((t - start) / 0.85);
  const e = easeOut(p);
  let opacity = e;
  if (outStart != null) opacity *= 1 - easeInOut(clamp((t - outStart) / outDur));
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translateY(${((1 - e) * y + extraY).toFixed(2)}px) ${base}`;
  return e;
}
function setScaleIn(el, start, dur, y = 40, outStart = null, outDur = 0.3) {
  const p = clamp((t - start) / dur);
  const e = easeOut(p);
  let opacity = e;
  if (outStart != null) opacity *= 1 - easeInOut(clamp((t - outStart) / outDur));
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translateY(${((1 - e) * y).toFixed(2)}px) scale(${(0.955 + 0.045 * e).toFixed(4)})`;
  return e;
}
function setScene(id, active) {
  const el = document.getElementById(id);
  el.style.visibility = active ? 'visible' : 'hidden';
  el.style.opacity = active ? '1' : '0';
}
function fmt(sec) {
  const s = Math.floor(clamp(sec, 0, 52.8));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/* ---------- core keyframes ---------- */
const CORE_KEYS = [
  { t: 0.0, x: 1350, y: 500, s: 0.22, a: 0 },
  { t: 0.7, x: 1350, y: 500, s: 0.78, a: 1 },
  { t: 2.4, x: 1350, y: 500, s: 1.0, a: 1 },
  { t: 4.4, x: 1365, y: 485, s: 1.02, a: 1 },
  { t: 4.8, x: 1410, y: 445, s: 1.04, a: 1 },
  { t: 9.4, x: 1410, y: 445, s: 1.04, a: 1 },
  { t: 9.8, x: 1560, y: 380, s: 0.82, a: 0.66 },
  { t: 14.2, x: 1560, y: 380, s: 0.82, a: 0.58 },
  { t: 14.9, x: 1480, y: 550, s: 0.56, a: 0.24 },
  { t: 21.2, x: 1480, y: 550, s: 0.56, a: 0.22 },
  { t: 22.0, x: 1300, y: 575, s: 0.48, a: 0.20 },
  { t: 28.4, x: 1300, y: 575, s: 0.48, a: 0.18 },
  { t: 29.2, x: 1490, y: 540, s: 0.50, a: 0.22 },
  { t: 35.6, x: 1490, y: 540, s: 0.50, a: 0.20 },
  { t: 36.2, x: 960, y: 530, s: 1.12, a: 0.34 },
  { t: 39.4, x: 960, y: 530, s: 1.12, a: 0.28 },
  { t: 39.8, x: 960, y: 530, s: 0.96, a: 0.18 },
  { t: 43.0, x: 960, y: 530, s: 0.96, a: 0.20 },
  { t: 43.7, x: 960, y: 310, s: 0.90, a: 0.85 },
  { t: 45.2, x: 960, y: 230, s: 0.78, a: 0.62 },
  { t: 48.4, x: 960, y: 230, s: 0.78, a: 0.55 },
  { t: 52.8, x: 960, y: 230, s: 0.75, a: 0.45 },
];
const coreEl = $('#core');
const starEl = $('.core-star');
const ringEls = { a: $('.ring-a'), b: $('.ring-b'), c: $('.ring-c'), d: $('.ring-d') };
const sweepEl = $('.core-sweep');

function coreAt(time) {
  let a = CORE_KEYS[0], b = CORE_KEYS[CORE_KEYS.length - 1];
  for (let i = 0; i < CORE_KEYS.length - 1; i++) {
    if (time >= CORE_KEYS[i].t && time <= CORE_KEYS[i + 1].t) { a = CORE_KEYS[i]; b = CORE_KEYS[i + 1]; break; }
  }
  const k = easeInOut(clamp((time - a.t) / Math.max(0.001, b.t - a.t)));
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    s: a.s + (b.s - a.s) * k,
    a: a.a + (b.a - a.a) * k,
  };
}

/* ---------- flash / blackout ---------- */
const FLASH_EVENTS = [
  { t: 4.8, s: 0.78, d: 0.11, c: '#fff1cf' },
  { t: 9.6, s: 0.50, d: 0.09, c: '#ffe9c2' },
  { t: 14.4, s: 0.42, d: 0.09, c: '#ffe9c2' },
  { t: 17.8, s: 0.42, d: 0.08, c: '#ffe7b8' },
  { t: 21.6, s: 0.56, d: 0.11, c: '#ffb79e' },
  { t: 28.8, s: 0.40, d: 0.09, c: '#ffe9c2' },
  { t: 36.0, s: 0.45, d: 0.09, c: '#ffe9c2' },
  { t: 39.6, s: 0.26, d: 0.07, c: '#ffe9c2' },
  { t: 43.2, s: 0.62, d: 0.12, c: '#ffe8bd' },
];
const LIGHT_FLASH = {
  4.8: '#e6f0ff',
  9.6: '#e8f2ff',
  14.4: '#e8f2ff',
  17.8: '#e8f2ff',
  21.6: '#ffe8ee',
  28.8: '#e8f2ff',
  36.0: '#e8f2ff',
  39.6: '#e8f2ff',
  43.2: '#e6f0ff',
};
const flashEl = $('#flash');
const blackoutEl = $('#blackout');
const redwashEl = $('#redwash');
const grainEl = $('#grain');
const progressFill = $('#progressFill');
const progressDot = $('#progressDot');
const chapterLabel = $('#chapterLabel');
const timeLabel = $('#timeLabel');
const bgGrid = $('#bgGrid');

/* ---------- master timeline ---------- */
function renderPromo(time) {
  t = clamp(time, 0, DURATION);

  // background ------------------------------------------------
  drawStars(t);
  bgGrid.style.opacity = ((LIGHT ? 0.52 : 0.22) + 0.06 * Math.sin(t * 0.4)).toFixed(3);
  grainEl.style.backgroundPosition = `${Math.floor(t * 11) % 512}px ${Math.floor(t * 17) % 512}px`;
  redwashEl.style.opacity = (t >= 21.6 && t < 28.8 ? 0.28 : 0).toFixed(3);

  // core ------------------------------------------------------
  const c = coreAt(t);
  const kick = t > 4.8 ? Math.pow(Math.max(0, 1 - ((t % 0.6) / 0.6)), 3) : 0;
  coreEl.style.left = `${c.x.toFixed(2)}px`;
  coreEl.style.top = `${c.y.toFixed(2)}px`;
  coreEl.style.transform = `translate(-50%, -50%) scale(${c.s.toFixed(4)})`;
  const coreAlpha = LIGHT && t >= 43.2 ? c.a * 0.30 : c.a;
  coreEl.style.opacity = clamp(coreAlpha * (1 + kick * 0.13)).toFixed(3);
  starEl.style.transform = `scale(${(1 + kick * 0.045).toFixed(4)}) rotate(${(t * 0.8).toFixed(2)}deg)`;
  ringEls.a.style.transform = `rotate(${(t * 9).toFixed(2)}deg)`;
  ringEls.b.style.transform = `rotate(${(-t * 13).toFixed(2)}deg)`;
  ringEls.c.style.transform = `rotate(${(t * 19).toFixed(2)}deg)`;
  ringEls.d.style.transform = `rotate(${(-t * 6).toFixed(2)}deg)`;
  sweepEl.style.transform = `rotate(${(t * 31).toFixed(2)}deg)`;
  $('.beam-h').style.opacity = (0.65 * c.a).toFixed(3);
  $('.beam-v').style.opacity = (0.45 * c.a).toFixed(3);
  $('.core-halo').style.opacity = clamp(0.84 + kick * 0.16).toFixed(3);
  const labelFade = 1 - easeInOut(clamp((t - 42.55) / 0.65));
  [...$$('.core-label')].forEach((el) => { el.style.opacity = (c.a * 0.8 * labelFade).toFixed(3); });

  // chrome ----------------------------------------------------
  progressFill.style.width = `${(t / DURATION * 100).toFixed(3)}%`;
  progressDot.style.left = `${(t / DURATION * 100).toFixed(3)}%`;
  timeLabel.textContent = `${fmt(t)} / 00:52`;
  let chapter = '00 / PRE-RAID';
  if (t >= 4.8) chapter = '00 / BUNKER';
  if (t >= 9.6) chapter = '01 / ARSENAL';
  if (t >= 14.4) chapter = '02 / ROULETTE';
  if (t >= 21.6) chapter = '03 / CONSEQUENCE';
  if (t >= 28.8) chapter = '04 / SQUAD';
  if (t >= 36.0) chapter = '05 / DOSSIERS';
  if (t >= 39.6) chapter = '06 / CHALLENGES';
  if (t >= 43.2) chapter = '07 / NEXT RAID';
  chapterLabel.textContent = chapter;

  // flash / fades ---------------------------------------------
  let f = 0;
  let fc = '#ffe9c2';
  for (const e of FLASH_EVENTS) if (t >= e.t && t < e.t + 0.8) {
    const v = e.s * Math.exp(-(t - e.t) / e.d);
    if (v > f) { f = v; fc = LIGHT ? (LIGHT_FLASH[e.t] || '#e8f2ff') : e.c; }
  }
  flashEl.style.background = fc;
  flashEl.style.opacity = clamp(f * (LIGHT ? 0.36 : 1)).toFixed(3);
  const fadeIn = 1 - easeOut(t / 0.85);
  const fadeOut = clamp((t - 51.85) / 0.95);
  blackoutEl.style.opacity = Math.max(fadeIn, fadeOut).toFixed(3);

  // 00 / cold open --------------------------------------------
  setScene('s1', t < 4.8);
  appear($('#s1k'), 0.8, 0.8, 18);
  appear($('#s1a'), 1.15, 1.05, 34);
  appear($('#s1b'), 2.3, 1.2, 46);
  appear($('#s1c'), 3.35, 0.85, 18);

  // 01 / brand ------------------------------------------------
  setScene('s2', t >= 4.8 && t < 9.6);
  appear($('#s2k'), 4.95, 0.55, 18);
  const pTitle = clamp((t - 5.02) / 0.95);
  const eTitle = easeOut(pTitle);
  $('#s2title').style.opacity = eTitle.toFixed(3);
  $('#s2title').style.transform = `translateY(${((1 - eTitle) * 54).toFixed(2)}px) scale(${(0.94 + 0.06 * eTitle).toFixed(4)})`;
  appear($('#s2sub'), 5.48, 0.8, 26);
  appear($('#s2en'), 5.8, 0.8, 15);
  appear($('#s2tag'), 6.15, 0.9, 34);
  appear($('#s2foot'), 6.85, 0.8, 15);

  // 02 / arsenal ----------------------------------------------
  setScene('s3', t >= 9.6 && t < 14.4);
  appear($('#s3k'), 9.72, 0.6, 18);
  appear($('#s3h'), 9.84, 0.85, 40);
  appear($('#s3p'), 10.25, 0.85, 28);
  appear($('#s3stats'), 10.4, 0.8, 28);
  appear($('#s3cap'), 12.1, 0.8, 15);
  const countEase = easeOut(clamp((t - 10.45) / 1.55));
  $$('#s3stats [data-count]').forEach((el) => {
    el.textContent = String(Math.round(Number(el.dataset.count) * countEase));
  });
  const fanBase = [
    'rotateZ(-6deg) rotateY(10deg)',
    'rotateZ(4deg) rotateY(-7deg)',
    'rotateZ(5deg) rotateY(8deg)',
    'rotateZ(-4deg) rotateY(-8deg)',
  ];
  ['.fan-1', '.fan-2', '.fan-3', '.fan-4'].forEach((sel, i) => {
    const el = $(sel);
    const start = 10.75 + i * 0.22;
    const p = clamp((t - start) / 0.95);
    const e = easeOut(p);
    const dx = i % 2 ? 22 : -22;
    el.style.opacity = e.toFixed(3);
    el.style.transform = `translate(${((1 - e) * dx).toFixed(2)}px, ${((1 - e) * 80 + Math.sin(t * 0.7 + i * 1.4) * 5).toFixed(2)}px) ${fanBase[i]}`;
  });

  // 03 / roulette ---------------------------------------------
  setScene('s4', t >= 14.4 && t < 21.6);
  appear($('#s4k'), 14.52, 0.55, 18);
  appear($('#s4h'), 14.66, 0.8, 36);
  appear($('#s4p'), 15.02, 0.8, 26);
  const spinStart = 15.64;
  const lockTime = 17.8;
  const spinning = t >= spinStart && t < lockTime;
  const locked = t >= lockTime;
  const pPanel = clamp((t - 14.52) / 0.95);
  const ePanel = easeOut(pPanel);
  $('#s4panel').style.opacity = ePanel.toFixed(3);
  $('#s4panel').style.transform = `translateY(${((1 - ePanel) * 60).toFixed(2)}px) scale(${(0.965 + 0.035 * ePanel).toFixed(4)})`;
  const consoleStatus = $('#consoleStatus');
  consoleStatus.textContent = locked ? 'LOCKED' : (spinning ? 'SPINNING…' : 'READY');
  consoleStatus.style.color = LIGHT
    ? (locked ? '#2563eb' : (spinning ? '#3b82f6' : '#64748b'))
    : (locked ? '#ffd48a' : (spinning ? '#efb55f' : '#8f8774'));
  const knobPull = easeOut(clamp((t - 15.52) / 0.22)) * (1 - easeInOut(clamp((t - 17.86) / 0.36)));
  const leverTrack = $('.promo-lever-track');
  const maxTop = Math.max(20, leverTrack.clientHeight - 68);
  $('#promoKnob').style.top = `${(12 + maxTop * knobPull).toFixed(2)}px`;
  const spinFrame = Math.floor((t - spinStart) * 16);
  reelEls.forEach((r, i) => {
    if (locked) {
      r.img.src = imgPath(r.final);
      r.img.style.opacity = '1';
      r.img.style.filter = LIGHT ? 'drop-shadow(0 8px 12px rgba(15, 23, 42, 0.14))' : 'drop-shadow(0 8px 12px rgba(0, 0, 0, 0.55))';
      r.name.style.opacity = '1';
      r.type.style.opacity = '1';
      r.el.style.borderColor = LIGHT ? 'rgba(37, 99, 235, 0.42)' : 'rgba(239, 181, 95, 0.42)';
      r.el.style.background = LIGHT ? '#ffffff' : 'linear-gradient(150deg, rgba(239, 181, 95, 0.08), rgba(0, 0, 0, 0.08)), #0d110b';
    } else if (spinning) {
      const idx = ((spinFrame * 7 + i * 3) % r.alts.length + r.alts.length) % r.alts.length;
      const src = imgPath(r.alts[idx]);
      if (r.img.getAttribute('src') !== src) r.img.src = src;
      r.img.style.opacity = '0.86';
      r.img.style.filter = LIGHT ? 'blur(1.4px) brightness(0.97) drop-shadow(0 8px 12px rgba(15, 23, 42, 0.10))' : 'blur(1.4px) brightness(0.88) drop-shadow(0 8px 12px rgba(0, 0, 0, 0.55))';
      r.name.style.opacity = '0.18';
      r.type.style.opacity = '0.18';
      r.el.style.borderColor = LIGHT ? 'rgba(37, 99, 235, 0.24)' : 'rgba(239, 181, 95, 0.22)';
      r.el.style.background = LIGHT ? '#ffffff' : 'linear-gradient(150deg, rgba(239, 181, 95, 0.035), rgba(0, 0, 0, 0.08)), #0d110b';
    } else {
      r.img.src = imgPath(r.final);
      r.img.style.opacity = '0.32';
      r.img.style.filter = LIGHT ? 'blur(1.8px) brightness(0.97)' : 'blur(1.8px) brightness(0.7)';
      r.name.style.opacity = '0.28';
      r.type.style.opacity = '0.28';
      r.el.style.borderColor = LIGHT ? 'rgba(148, 163, 184, 0.35)' : 'rgba(239, 181, 95, 0.16)';
      r.el.style.background = LIGHT ? '#f8fafc' : 'linear-gradient(150deg, rgba(253, 230, 188, 0.035), rgba(0, 0, 0, 0.08)), #0d110b';
    }
  });
  const pCh = clamp((t - 18.48) / 0.9);
  const eCh = easeOut(pCh);
  $('#s4challenge').style.opacity = eCh.toFixed(3);
  $('#s4challenge').style.transform = `translateY(${((1 - eCh) * 46).toFixed(2)}px)`;

  // 04 / consequence ------------------------------------------
  setScene('s5', t >= 21.6 && t < 28.8);
  appear($('#s5k'), 21.76, 0.55, 18);
  appear($('#s5h1'), 21.9, 0.75, 32);
  appear($('#s5h2'), 22.5, 0.75, 32);
  appear($('#s5p'), 22.9, 0.75, 24);
  appear($('#s5hidden'), 22.2, 0.8, 28);
  appear($('#s5cap'), 25.4, 0.8, 16);
  const pcBase = ['rotateZ(-3.5deg)', 'rotateZ(3.5deg)'];
  [['#pc1', 23.0], ['#pc2', 23.32]].forEach(([sel, start], i) => {
    const el = $(sel);
    const p = clamp((t - start) / 0.8);
    const e = easeOut(p);
    el.style.opacity = e.toFixed(3);
    el.style.transform = `translate(${((1 - e) * 40).toFixed(2)}px, ${((1 - e) * 70 + Math.sin(t * 0.8 + i) * 4).toFixed(2)}px) ${pcBase[i]}`;
  });

  // 05 / squad ------------------------------------------------
  setScene('s6', t >= 28.8 && t < 36.0);
  appear($('#s6k'), 28.96, 0.55, 18);
  appear($('#s6h'), 29.1, 0.85, 34);
  appear($('#s6p'), 29.55, 0.8, 24);
  appear($('#s6chips'), 31.2, 0.8, 16);
  const pCode = clamp((t - 29.15) / 0.9);
  const eCode = easeOut(pCode);
  $('#s6code').style.opacity = eCode.toFixed(3);
  $('#s6code').style.transform = `translateY(${((1 - eCode) * 40).toFixed(2)}px) translateX(${((1 - eCode) * 40).toFixed(2)}px)`;
  const pPoster = clamp((t - 30.1) / 0.9);
  const ePoster = easeOut(pPoster);
  $('#s6poster').style.opacity = ePoster.toFixed(3);
  $('#s6poster').style.transform = `translateY(${((1 - ePoster) * 50).toFixed(2)}px) rotateZ(${(-3 + Math.sin(t * 0.7) * 0.6).toFixed(2)}deg)`;

  // 06 / dossiers ---------------------------------------------
  setScene('s7', t >= 36.0 && t < 39.6);
  appear($('#s7k'), 36.1, 0.55, 18);
  appear($('#s7h'), 36.22, 0.8, 34);
  appear($('#s7p'), 36.6, 0.8, 24);
  appear($('#s7note'), 38.55, 0.8, 14);
  wall.style.transform = `translate3d(0, ${(-(t - 36) * 4).toFixed(2)}px, 0) rotateX(3deg) rotateY(-1.8deg) rotateZ(-0.7deg) scale(1.03)`;
  wallCards.forEach((el, i) => {
    const start = 36.08 + i * 0.035;
    const p = clamp((t - start) / 0.7);
    const e = easeOut(p);
    el.style.opacity = e.toFixed(3);
    el.style.transform = `translateY(${((1 - e) * 34).toFixed(2)}px)`;
  });

  // 07 / challenges -------------------------------------------
  setScene('s7b', t >= 39.6 && t < 43.2);
  appear($('#s7bk'), 39.72, 0.55, 18);
  appear($('#s7bh'), 39.86, 0.8, 34);
  appear($('#s7bp'), 40.24, 0.8, 24);
  appear($('#s7bfoot'), 41.15, 0.8, 14);
  const ccBase = ['rotateZ(-1.8deg)', 'rotateZ(2deg)', 'rotateZ(-0.8deg)'];
  ['.cc-1', '.cc-2', '.cc-3'].forEach((sel, i) => {
    const el = $(sel);
    const start = 40.0 + i * 0.16;
    const p = clamp((t - start) / 0.8);
    const e = easeOut(p);
    el.style.opacity = e.toFixed(3);
    el.style.transform = `translateY(${((1 - e) * 54 + Math.sin(t * 0.7 + i) * 4).toFixed(2)}px) ${ccBase[i]}`;
  });

  // 08 / finale -----------------------------------------------
  setScene('s8', t >= 43.2);
  appear($('#s8pre'), 43.32, 0.8, 32, 44.82, 0.28);
  appear($('#s8line'), 43.9, 0.9, 42, 44.82, 0.28);
  const brandReveal = clamp((t - 45.25) / 1.0);
  const eBrand = easeOut(brandReveal);
  $('#s8brand').style.opacity = eBrand.toFixed(3);
  $('#s8brand').style.transform = `translateY(${((1 - eBrand) * 40).toFixed(2)}px) scale(${(0.95 + 0.05 * eBrand).toFixed(4)})`;
  appear($('#s8sub'), 45.72, 0.8, 22);
  appear($('#s8tag'), 46.1, 0.85, 30);
  appear($('#s8cta'), 47.0, 0.8, 18);
  appear($('#s8dis'), 47.7, 0.8, 14);
}

/* ---------- entry point ---------- */
async function init() {
  await Promise.all(preloadUrls.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  })));
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  renderPromo(0);
  window.promoReady = true;
}

window.renderPromo = renderPromo;
window.promoDuration = DURATION;
window.promoFps = 30;
init();
