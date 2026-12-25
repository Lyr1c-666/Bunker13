// Build the offline item dataset + icon assets from tarkov.dev's public JSON API.
// Source: https://json.tarkov.dev/regular/items and /regular/items_zh
// Images are the original item renders served by assets.tarkov.dev (webp), downloaded untouched.
// For modular guns we use the item's default in-game preset render (full gun), never the bare receiver icon.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const cacheDir = path.resolve(root, '../_tmp/tarkov');
const outData = path.join(root, 'src/data/items.json');
const outMeta = path.join(root, 'src/data/meta.json');
const iconsDir = path.join(root, 'public/items');
const postersCacheDir = path.join(root, 'scripts/.cache/posters');
fs.mkdirSync(path.dirname(outData), { recursive: true });
fs.mkdirSync(iconsDir, { recursive: true });
fs.mkdirSync(postersCacheDir, { recursive: true });
// Use B13_RESET_ICONS=1 for a from-scratch image rebuild; otherwise reuse validated local files.
if (process.env.B13_RESET_ICONS === '1') fs.rmSync(iconsDir, { recursive: true, force: true });
fs.mkdirSync(iconsDir, { recursive: true });

async function getJson(url, cacheName) {
  const file = path.join(cacheDir, cacheName);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.mkdirSync(cacheDir, { recursive: true });
  const res = await fetch(url, { headers: { 'user-agent': 'Bunker13/1.0 (non-commercial fan project)' } });
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  const text = await res.text();
  fs.writeFileSync(file, text, 'utf8');
  return JSON.parse(text);
}

const raw = await getJson('https://json.tarkov.dev/regular/items', 'items.json');
const zhRaw = await getJson('https://json.tarkov.dev/regular/items_zh', 'items_zh.json');
const enRaw = await getJson('https://json.tarkov.dev/regular/items_en', 'items_en.json');
const zh = zhRaw.data;
const en = enRaw.data;
const items = Object.values(raw.data.items);
const categories = raw.data.itemCategories;
const catById = Object.fromEntries(Object.values(categories).map(c => [c.id, c.normalizedName]));

const POOL_DEFS = {
  weapon: {
    label: '主武器',
    classes: {
      'assault-rifle': '突击步枪',
      'assault-carbine': '突击卡宾枪',
      'smg': '冲锋枪',
      'shotgun': '霰弹枪',
      'sniper-rifle': '狙击步枪',
      'marksman-rifle': '精确射手步枪',
      'machinegun': '机枪',
      'l-m-g': '轻机枪',
      's-a-w': '班用自动武器',
    },
    types: ['gun'],
    priceTier: true,
  },
  sidearm: {
    label: '副武器',
    classes: {
      'handgun': '手枪',
      'revolver': '左轮手枪',
      'revolver-pistol': '转轮手枪',
    },
    types: ['gun'],
    priceTier: true,
  },
  helmet: {
    label: '头盔',
    priceTier: true,
    types: ['helmet', 'wearable'],
  },
  armor: {
    label: '防弹衣',
    priceTier: true,
    types: ['armor', 'wearable'],
  },
  rig: {
    label: '普通胸挂',
    armorTier: false,
    types: ['rig', 'wearable'],
    priceTier: true,
  },
  plate: {
    label: '插板胸挂',
    priceTier: true,
    types: ['rig', 'wearable'],
  },
  backpack: {
    label: '背包',
    types: ['backpack', 'wearable'],
    priceTier: true,
  },
  headset: {
    label: '耳机',
    types: ['headphones', 'wearable'],
    priceTier: true,
  },
};

const classLabels = Object.assign({}, POOL_DEFS.weapon.classes, POOL_DEFS.sidearm.classes);
const PRESET_TYPES = new Set(['preset']);

// Modular guns are stored in the API as receivers/parts. Their complete-gun render lives on the
// default in-game preset item (properties.default === true, properties.baseItem === gunId).
const defaultPresetByBase = new Map();
for (const it of items) {
  const p = it.properties || {};
  if (p.propertiesType === 'ItemPropertiesPreset' && p.baseItem && p.default === true) {
    if (!defaultPresetByBase.has(p.baseItem)) defaultPresetByBase.set(p.baseItem, it);
  }
}

function armorClassOf(it) {
  const p = it.properties || {};
  return p.armor?.class ?? p.armorClass ?? p.class ?? null;
}

function poolOf(it) {
  const cs = (it.categories || []).map(id => catById[id]).filter(Boolean);
  const t = it.types || [];
  const pt = it.properties?.propertiesType || '';
  if (t.includes('preset') || pt === 'ItemPropertiesPreset') return null;
  if (t.includes('gun') && pt === 'ItemPropertiesWeapon') {
    const wc = Object.keys(POOL_DEFS.weapon.classes).find(c => cs.includes(c));
    if (wc && !t.includes('specialSlot')) return { pool: 'weapon', cls: wc };
    const sc = Object.keys(POOL_DEFS.sidearm.classes).find(c => cs.includes(c));
    if (sc) return { pool: 'sidearm', cls: sc };
    return null;
  }
  if (cs.includes('plate-carrier') && pt === 'ItemPropertiesChestRig' && t.includes('rig')) return { pool: 'plate' };
  if (cs.includes('chest-rig') && !cs.includes('plate-carrier') && pt === 'ItemPropertiesChestRig' && t.includes('rig')) return { pool: 'rig' };
  if (cs.includes('helmet') && pt === 'ItemPropertiesHelmet' && (t.includes('helmet') || t.includes('wearable'))) return { pool: 'helmet' };
  if (cs.includes('armor') && pt === 'ItemPropertiesArmor' && t.includes('armor')) return { pool: 'armor' };
  if (cs.includes('backpack') && pt === 'ItemPropertiesBackpack' && t.includes('backpack')) return { pool: 'backpack' };
  if (cs.includes('headphones') && t.includes('headphones')) return { pool: 'headset' };
  return null;
}

// Group candidate items; each item goes into exactly one pool.
const byPool = {};
for (const it of items) {
  const info = poolOf(it);
  if (!info) continue;
  const name = zh[it.id + ' Name'] || it.name;
  const short = zh[it.id + ' ShortName'] || it.shortName || '';
  if (!name || name.includes(' Name')) continue;
  if (!it.iconLink) continue;
  let imageItem = it;
  if (info.pool === 'weapon' || info.pool === 'sidearm') {
    const preset = defaultPresetByBase.get(it.id);
    if (preset) imageItem = preset;
  }
  const highResUrl = imageItem.image512pxLink || it.image512pxLink || null;
  const fallbackUrl = imageItem.iconLink || it.iconLink;
  const posterIconUrl = String(imageItem.iconLink || it.iconLink || '').replace(/^http:/, 'https:');
  if (!highResUrl && !fallbackUrl) continue;
  const candidate = {
    raw: it,
    id: it.id,
    name,
    nameEn: en[it.id + ' Name'] || it.name,
    shortName: short.replace(/\s+Name$/, ''),
    description: zh[it.id + ' Description'] || en[it.id + ' Description'] || it.description || '',
    pool: info.pool,
    cls: info.cls || null,
    classLabel: info.cls ? (classLabels[info.cls] || info.cls) : POOL_DEFS[info.pool].label,
    armorClass: armorClassOf(it),
    price: Number(it.basePrice ?? it.avg24hPrice ?? 0) || 0,
    weight: Number(it.weight ?? 0) || 0,
    icon: `items/${it.id}.webp`,
    iconUrl: String(highResUrl || fallbackUrl).replace(/^http:/, 'https:'),
    iconSource: highResUrl ? '512' : 'icon',
    posterIconUrl,
  };
  (byPool[info.pool] ||= []).push(candidate);
}

// Price tiers per pool via 1/3 and 2/3 quantiles.
function priceTierOf(price, sorted) {
  if (!sorted.length) return 2;
  const t1 = sorted[Math.floor(sorted.length / 3)];
  const t2 = sorted[Math.floor((sorted.length * 2) / 3)];
  if (price <= t1) return 1;
  if (price <= t2) return 2;
  return 3;
}
for (const [pool, list] of Object.entries(byPool)) {
  const sorted = list.map(x => x.price).sort((a, b) => a - b);
  for (const x of list) x.tier = priceTierOf(x.price, sorted);
}

// Deduplicate by id within each pool.
for (const pool of Object.keys(byPool)) {
  const seen = new Set();
  byPool[pool] = byPool[pool].filter(x => (seen.has(x.id) ? false : (seen.add(x.id), true)));
}

// Download original 512px item renders (untouched); fall back to the original 64px icon only if needed.
async function fetchIcon(cand) {
  const dest = path.join(iconsDir, `${cand.id}.webp`);
      if (fs.existsSync(dest) && fs.statSync(dest).size > 100) return true;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(cand.iconUrl, { headers: { 'user-agent': 'Bunker13/1.0 (non-commercial fan project)' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 100) throw new Error('tiny');
      // webp magic: RIFF....WEBP
      if (!(buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP')) throw new Error('not webp');
      fs.writeFileSync(dest, buf);
      return true;
    } catch (e) {
      if (attempt === 2) {
        console.warn('icon fail', cand.id, cand.name, e.message);
        return false;
      }
      await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return false;
}
const allCandidates = Object.values(byPool).flat();
async function fetchPosterIcon(cand) {
  const dest = path.join(postersCacheDir, `${cand.id}.webp`);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 100) {
    return 'data:image/webp;base64,' + fs.readFileSync(dest).toString('base64');
  }
  if (!cand.posterIconUrl) return null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(cand.posterIconUrl, { headers: { 'user-agent': 'Bunker13/1.0 (non-commercial fan project)' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 100) throw new Error('tiny');
      if (!(buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP')) throw new Error('not webp');
      fs.writeFileSync(dest, buf);
      cand.posterIcon = 'data:image/webp;base64,' + buf.toString('base64');
      return cand.posterIcon;
    } catch {
      await new Promise(r => setTimeout(r, 300 * (attempt + 1)));
    }
  }
  return null;
}
let done = 0, failed = 0;
const queue = [...allCandidates];
const workers = Array.from({ length: 12 }, async () => {
  while (queue.length) {
    const cand = queue.shift();
    const ok = await fetchIcon(cand);
    if (ok) {
      const poster = await fetchPosterIcon(cand);
      if (poster) cand.posterIcon = poster;
      done++;
    } else failed++;
    if ((done + failed) % 50 === 0) console.log(`icons ${done + failed}/${allCandidates.length}`);
  }
});
await Promise.all(workers);

// Remove failed items.
const finalItems = [];
const counts = {};
for (const [pool, list] of Object.entries(byPool)) {
  const good = list.filter(x => fs.existsSync(path.join(iconsDir, `${x.id}.webp`)));
  counts[pool] = { total: good.length, tiers: [1, 2, 3].map(t => good.filter(x => x.tier === t).length) };
  for (const x of good) {
    finalItems.push({
      id: x.id,
      name: x.name,
      nameEn: x.nameEn,
      shortName: x.shortName,
      description: x.description,
      posterIcon: x.posterIcon || x.icon,
      pool: x.pool,
      cls: x.cls,
      classLabel: x.classLabel,
      tier: x.tier,
      armorClass: x.armorClass,
      price: x.price,
      weight: x.weight,
      icon: x.icon,
    });
  }
}

// Remove stale icons to keep the bundle clean? Keep only referenced icons in public/items.
const referenced = new Set(finalItems.map(x => `${x.id}.webp`));
for (const f of fs.readdirSync(iconsDir)) {
  if (!referenced.has(f)) fs.rmSync(path.join(iconsDir, f), { force: true });
}

const versionSeed = JSON.stringify(finalItems.map(x => x.id + ':' + x.tier + ':' + x.armorClass)).length + ':' + finalItems.length;
fs.writeFileSync(outData, JSON.stringify(finalItems, null, 0), 'utf8');
const meta = {
  source: 'https://tarkov.dev',
  api: 'https://json.tarkov.dev/regular/items + item icons from assets.tarkov.dev',
  fetchedAt: new Date().toISOString(),
  dataset: 'tarkov-dev-regular-' + (raw.data.items && Object.keys(raw.data.items).length) + '-' + new Date().toISOString().slice(0, 10),
  versionSeed,
  total: finalItems.length,
  counts,
  note: 'Non-official fan tool. Item names and original icons belong to Battlestate Games / Escape from Tarkov; data via tarkov.dev.',
};
fs.writeFileSync(outMeta, JSON.stringify(meta, null, 2), 'utf8');
console.log('FINAL', finalItems.length, 'items; failed icons', failed);
console.log(JSON.stringify(counts, null, 2));
const weaponPresetCoverage = [...byPool.weapon, ...byPool.sidearm].filter(x => defaultPresetByBase.has(x.id)).length;
console.log('weapons/sidearms rendered from default preset:', weaponPresetCoverage, '/', (byPool.weapon?.length || 0) + (byPool.sidearm?.length || 0));
