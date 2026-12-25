import { CHALLENGES, CHALLENGE_MAP } from '../data/challenges';
import { STYLES } from '../data/styles';
import { datasetVersion, ITEMS, ITEM_INDEX } from './items';
import { validateDraw } from './draw';
import type { DrawResult, Item, Loadout, Route } from './types';

export const CODE_PREFIX = 'B13';
const CODE_VERSION = '1';
const SLOT_ORDER = ['weapon', 'sidearm', 'helmet', 'armor', 'rig', 'backpack', 'headset'] as const;

function checksum(payload: string): string {
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function encodeResult(result: DrawResult): string {
  const styleIdx = STYLES.findIndex(s => s.id === result.styleId);
  const challengeIdx = CHALLENGES.findIndex(c => c.id === result.challengeId);
  if (styleIdx < 0 || challengeIdx < 0) throw new Error('Unknown dossier or challenge');
  const indices = SLOT_ORDER.map(slot => {
    const item = result.loadout[slot];
    if (!item) return -1;
    const idx = ITEM_INDEX.get(item.id);
    if (idx == null) throw new Error(`Unknown item ${item.id}`);
    return idx;
  });
  const routeCode = result.route === 'plate' ? 'P' : 'N';
  const slotText = indices.map(i => (i < 0 ? '' : String(i))).join(',');
  const payload = [CODE_PREFIX, CODE_VERSION, datasetVersion(), String(styleIdx), routeCode, slotText, String(challengeIdx)].join('-');
  return `${payload}-${checksum(payload)}`;
}

/** Accept a raw code, a quoted code, or a URL containing ?c= / #c=. */
export function normalizeCodeInput(input: string): string {
  let s = input.trim();
  s = s.replace(/^["'`]+|["'`]+$/g, '').trim();
  const m = s.match(/[?&#]c=([^&#\s]+)/);
  if (m) s = decodeURIComponent(m[1]);
  const at = s.search(/B13-/i);
  if (at > 0) s = s.slice(at);
  return s.trim().toUpperCase();
}

export function decodeResult(input: string): DrawResult {
  const code = normalizeCodeInput(input);
  const parts = code.split('-');
  if (parts.length !== 8) throw new Error('配装码长度不对');
  const [prefix, version, dataVersion, styleRaw, routeRaw, slotRaw, challengeRaw, sum] = parts;
  const payload = parts.slice(0, 7).join('-');
  if (prefix !== CODE_PREFIX) throw new Error('不是 Bunker 13 配装码');
  if (version !== CODE_VERSION) throw new Error('配装码版本不受支持');
  if (dataVersion !== datasetVersion()) throw new Error('配装码与当前物品库版本不匹配');
  if (checksum(payload) !== sum) throw new Error('配装码校验失败');
  const styleIdx = Number(styleRaw);
  const challengeIdx = Number(challengeRaw);
  const style = STYLES[styleIdx];
  const challenge = CHALLENGES[challengeIdx];
  if (!style) throw new Error('未知行动档案');
  if (!challenge) throw new Error('未知挑战');

  const indices = slotRaw.split(',').map(part => (part === '' ? -1 : Number(part)));
  if (indices.length !== SLOT_ORDER.length || indices.some(n => !Number.isInteger(n) || n < -1 || n >= ITEMS.length)) {
    throw new Error('物品索引无效');
  }
  const route: Route = routeRaw === 'P' ? 'plate' : routeRaw === 'N' ? 'normal' : (() => { throw new Error('路线无效'); })();
  const items: Partial<Record<(typeof SLOT_ORDER)[number], Item | null>> = {};
  SLOT_ORDER.forEach((slot, i) => {
    const idx = indices[i];
    if ((slot === 'armor' || slot === 'helmet' || slot === 'headset') && idx === -1) items[slot] = null;
    else if (idx === -1) throw new Error(`缺少 ${slot} 物品`);
    else items[slot] = ITEMS[idx];
  });
  const loadout = items as unknown as Loadout;
  const result: DrawResult = { styleId: style.id, route, loadout, challengeId: challenge.id };
  if (!validateDraw(result)) throw new Error('配装码内容不合法（物品、档案或头盔/耳机兼容性不匹配）');
  return result;
}

export function shareUrlFor(code: string, locationLike?: { protocol: string; origin: string; pathname: string; search: string }): string | null {
  const loc = locationLike || (typeof window !== 'undefined' ? window.location : null);
  if (!loc) return null;
  if (!/^https?:$/.test(loc.protocol)) return null;
  const base = `${loc.origin}${loc.pathname}`;
  return `${base}?c=${encodeURIComponent(code)}`;
}

export function challengeForResult(result: DrawResult) {
  return CHALLENGE_MAP.get(result.challengeId)!;
}
