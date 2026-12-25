import rawItems from '../data/items.json';
import meta from '../data/meta.json';
import type { Item, PoolId } from './types';

export const ITEMS = rawItems as Item[];
export const ITEM_MAP = new Map(ITEMS.map(i => [i.id, i]));
export const ITEM_INDEX = new Map(ITEMS.map((i, idx) => [i.id, idx]));
export const META = meta;

export function itemsInPool(pool: PoolId): Item[] {
  return ITEMS.filter(i => i.pool === pool);
}

export function datasetVersion(): string {
  // short deterministic version tag for share codes
  const input = String((meta as { versionSeed?: string }).versionSeed || 'b13');
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(-4);
}
