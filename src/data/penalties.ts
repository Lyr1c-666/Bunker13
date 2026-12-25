export type PenaltyScope = 'current' | 'next';

export interface Penalty {
  id: string;
  title: string;
  rule: string;
  scope: PenaltyScope;
}

/**
 * Failure tickets ("罚单"). Drawn by hand after a raid; the app never watches the game.
 * "current" tickets apply during the same raid, "next" tickets constrain the following raid.
 */
export const PENALTIES: Penalty[] = [
  {
    id: 'penalty-thunder',
    title: '雷霆配装',
    rule: '下一局强制使用雷霆配装：高价档突击步枪 + 2 级防弹衣，普通胸挂路线；头盔由雷霆配装决定（可能不戴）。',
    scope: 'next',
  },
  {
    id: 'penalty-tribute',
    title: '进贡',
    rule: '下一局撤离前，丢掉背包里 1 件战利品，交给队友捡取。',
    scope: 'next',
  },
  {
    id: 'penalty-bald',
    title: '裸头',
    rule: '下一局不戴头盔；进图后摘下并丢弃。',
    scope: 'next',
  },
  {
    id: 'penalty-silence',
    title: '静默',
    rule: '下一局全程禁用语音报点。',
    scope: 'next',
  },
  {
    id: 'penalty-frugal',
    title: '节衣缩食',
    rule: '下一局强制使用经济局（全部低价档）配装。',
    scope: 'next',
  },
  {
    id: 'penalty-extra',
    title: '加试',
    rule: '下一局额外再抽 1 张挑战，两张挑战同时生效。',
    scope: 'next',
  },
  {
    id: 'penalty-butterfingers',
    title: '手滑',
    rule: '下一局最多携带 1 个备用弹匣（不含枪内弹匣）。',
    scope: 'next',
  },
  {
    id: 'penalty-nopain',
    title: '断药',
    rule: '下一局不能使用止痛药。',
    scope: 'next',
  },
  {
    id: 'penalty-givefirst',
    title: '让利',
    rule: '下一局你遇到的第一个容器，必须让队友先搜。',
    scope: 'next',
  },
  {
    id: 'penalty-swapgun',
    title: '换枪',
    rule: '下一局主武器必须与上一局不同；从同一物品池重新抽取。',
    scope: 'next',
  },
  {
    id: 'penalty-obd',
    title: 'OBD 针剂',
    rule: '当局必须扎一根 Obdolbos 鸡尾酒兴奋剂注射器（OBD，原版，不是 Obdolbos 2）。',
    scope: 'current',
  },
];

export const PENALTY_MAP = new Map(PENALTIES.map(p => [p.id, p]));

/** Draw distinct tickets (hidden challenge failure uses two). */
export function drawPenalties(count: number, rng: () => number = Math.random): Penalty[] {
  const pool = [...PENALTIES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, Math.min(count, pool.length)));
}
