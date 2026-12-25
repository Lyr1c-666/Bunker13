export type PoolId =
  | 'weapon'
  | 'sidearm'
  | 'helmet'
  | 'armor'
  | 'rig'
  | 'plate'
  | 'backpack'
  | 'headset';

export interface Item {
  id: string;
  name: string;
  nameEn: string;
  shortName: string;
  description: string;
  /** 64px original icon embedded as data URL, safe for canvas/poster export */
  posterIcon: string;
  pool: PoolId;
  cls: string | null;
  classLabel: string;
  tier: number;
  armorClass: number | null;
  price: number;
  weight: number;
  icon: string;
}

export type Route = 'normal' | 'plate';

export interface Loadout {
  weapon: Item;
  sidearm: Item;
  helmet: Item | null;
  /** null when a plate carrier is used instead of a body armor */
  armor: Item | null;
  /** normal chest rig for route=normal, plate carrier for route=plate */
  rig: Item;
  backpack: Item;
  /** null when the helmet blocks the headphone slot (e.g. hard hats) */
  headset: Item | null;
}

export interface DrawResult {
  styleId: string;
  route: Route;
  loadout: Loadout;
  challengeId: string;
}
