import { CHALLENGES, type Challenge } from '../data/challenges';
import { STYLES, STYLE_MAP, type StyleDef } from '../data/styles';
import { filterCompatibleHeadsets, isHeadsetCompatible } from './compat';
import { ITEMS } from './items';
import type { Item, Loadout, Route } from './types';

export type Rng = () => number;

export interface SlotPools {
  weapon: Item[];
  sidearm: Item[];
  helmet: Item[];
  armor: Item[];
  rig: Item[];
  backpack: Item[];
  headset: Item[];
}

export type StyleSelection = string | 'random' | null | undefined;

function inList(allowed: number[] | undefined, value: number): boolean {
  return !allowed || allowed.includes(value);
}

function inRange(range: [number, number] | undefined, value: number | null): boolean {
  if (!range) return true;
  if (value == null) return false;
  return value >= range[0] && value <= range[1];
}

function pool(poolId: Item['pool']): Item[] {
  return ITEMS.filter(i => i.pool === poolId);
}

/**
 * Resolve the exact legal item pools for one dossier + route.
 * - route "normal": body armor + normal chest rig.
 * - route "plate":  plate carrier (in the rig slot) and NO body armor.
 */
export function getStylePools(style: StyleDef, route: Route): SlotPools {
  const f = style.filters;
  const weapon = pool('weapon').filter(i =>
    (!f.weaponClasses || (i.cls != null && f.weaponClasses.includes(i.cls))) && inList(f.weaponTiers, i.tier)
  );
  const sidearm = pool('sidearm').filter(i => inList(f.sidearmTiers, i.tier));
  const helmet = pool('helmet').filter(i => inRange(f.helmetClasses, i.armorClass) && inList(f.helmetTiers, i.tier));
  const armor = route === 'normal'
    ? pool('armor').filter(i => inRange(f.armorClasses, i.armorClass) && inList(f.armorTiers, i.tier))
    : [];
  const rig = route === 'normal'
    ? pool('rig').filter(i => inList(f.rigTiers, i.tier))
    : pool('plate').filter(i => inRange(f.plateClasses, i.armorClass) && inList(f.plateTiers, i.tier));
  const backpack = pool('backpack').filter(i => inList(f.backpackTiers, i.tier));
  const headset = pool('headset').filter(i => inList(f.headsetTiers, i.tier));
  return { weapon, sidearm, helmet, armor, rig, backpack, headset };
}

export function routeFeasible(style: StyleDef, route: Route): boolean {
  const p = getStylePools(style, route);
  const required = route === 'normal'
    ? [p.weapon, p.sidearm, p.helmet, p.armor, p.rig, p.backpack, p.headset]
    : [p.weapon, p.sidearm, p.helmet, p.rig, p.backpack, p.headset];
  return required.every(a => a.length > 0);
}

export function pick<T>(arr: T[], rng: Rng): T {
  if (!arr.length) throw new Error('Empty item pool');
  const idx = Math.min(arr.length - 1, Math.max(0, Math.floor(rng() * arr.length)));
  return arr[idx];
}

function chooseStyle(styleId: StyleSelection, rng: Rng): StyleDef {
  if (styleId && styleId !== 'random') {
    const s = STYLE_MAP.get(styleId);
    if (!s) throw new Error(`Unknown dossier: ${styleId}`);
    return s;
  }
  return pick(STYLES, rng);
}

function chooseRoute(style: StyleDef, rng: Rng): Route {
  if (style.route !== 'any') {
    if (!routeFeasible(style, style.route)) throw new Error(`Dossier ${style.id} has no items for route ${style.route}`);
    return style.route;
  }
  const normalOk = routeFeasible(style, 'normal');
  const plateOk = routeFeasible(style, 'plate');
  if (normalOk && plateOk) return rng() < 0.5 ? 'normal' : 'plate';
  if (normalOk) return 'normal';
  if (plateOk) return 'plate';
  throw new Error(`Dossier ${style.id} has no feasible route`);
}

export function drawChallenge(rng: Rng): Challenge {
  const hidden = rng() < 0.12;
  const list = CHALLENGES.filter(c => c.hidden === hidden);
  return pick(list, rng);
}

export interface DrawOptions {
  styleId?: StyleSelection;
  rng?: Rng;
}

export function drawLoadout(opts: DrawOptions = {}) {
  const rng = opts.rng || Math.random;
  const style = chooseStyle(opts.styleId, rng);
  const route = chooseRoute(style, rng);
  const p = getStylePools(style, route);
  const noHelmet = !!style.noHelmetChance && rng() < style.noHelmetChance;
  const weapon = pick(p.weapon, rng);
  const sidearm = pick(p.sidearm, rng);
  const helmet = noHelmet ? null : pick(p.helmet, rng);
  const armor = route === 'normal' ? pick(p.armor, rng) : null;
  const rig = pick(p.rig, rng);
  const backpack = pick(p.backpack, rng);
  const allowedHeadsets = filterCompatibleHeadsets(helmet, p.headset);
  const loadout: Loadout = {
    weapon,
    sidearm,
    helmet,
    armor,
    rig,
    backpack,
    headset: allowedHeadsets.length ? pick(allowedHeadsets, rng) : null,
  };
  const challenge = drawChallenge(rng);
  return {
    styleId: style.id,
    route,
    loadout,
    challengeId: challenge.id,
  };
}

/** Verify that a deserialized result is legal for its dossier and route. */
export function validateDraw(result: { styleId: string; route: Route; loadout: Loadout; challengeId: string }): boolean {
  const style = STYLE_MAP.get(result.styleId);
  if (!style) return false;
  if (style.route !== 'any' && style.route !== result.route) return false;
  if (!routeFeasible(style, result.route)) return false;
  const p = getStylePools(style, result.route);
  const checks: Array<[Item[] | null, Item | null]> = [
    [p.weapon, result.loadout.weapon],
    [p.sidearm, result.loadout.sidearm],
    [p.rig, result.loadout.rig],
    [p.backpack, result.loadout.backpack],
  ];
  for (const [allowed, item] of checks) {
    if (!item || !allowed || !allowed.some(x => x.id === item.id)) return false;
  }
  if (result.loadout.helmet === null) {
    if (!style.noHelmetChance) return false;
  } else if (!p.helmet.some(x => x.id === result.loadout.helmet!.id)) {
    return false;
  }
  const headset = result.loadout.headset;
  if (headset) {
    if (!p.headset.some(x => x.id === headset.id)) return false;
    if (result.loadout.helmet && !isHeadsetCompatible(result.loadout.helmet, headset)) return false;
  } else {
    // Missing headset is legal only when the drawn helmet cannot wear any allowed headset.
    if (!result.loadout.helmet) return false;
    if (filterCompatibleHeadsets(result.loadout.helmet, p.headset).length > 0) return false;
  }
  if (result.route === 'plate') {
    if (result.loadout.armor !== null) return false;
    if (result.loadout.rig.pool !== 'plate') return false;
  } else {
    if (!result.loadout.armor) return false;
    if (result.loadout.armor.pool !== 'armor') return false;
    if (result.loadout.rig.pool !== 'rig') return false;
  }
  return CHALLENGES.some(c => c.id === result.challengeId);
}
