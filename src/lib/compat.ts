import raw from '../data/compat.json';
import type { Item } from './types';

interface CompatFile {
  source: string;
  capturedAt: string;
  gameDataUpdated: string | null;
  note: string;
  helmets: Record<string, string[]>;
}

export const COMPAT = raw as CompatFile;
export const HELMET_HEADSET_COMPAT = COMPAT.helmets;

/** IDs of headsets that can be worn with this helmet (empty = no headset possible). */
export function compatibleHeadsetIds(helmetId: string): string[] {
  return HELMET_HEADSET_COMPAT[helmetId] || [];
}

export function isHeadsetCompatible(helmet: Item, headset: Item): boolean {
  return compatibleHeadsetIds(helmet.id).includes(headset.id);
}

/** Intersect a dossier's allowed headset pool with the helmet's game-legal headset pool. */
export function filterCompatibleHeadsets(helmet: Item | null, candidates: Item[]): Item[] {
  if (!helmet) return candidates;
  const allowed = new Set(compatibleHeadsetIds(helmet.id));
  return candidates.filter(headset => allowed.has(headset.id));
}
