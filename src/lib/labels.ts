import type { PoolId } from './types';

export const POOL_LABELS: Record<PoolId, string> = {
  weapon: '主武器',
  sidearm: '副武器',
  helmet: '头盔',
  armor: '防弹衣',
  rig: '普通胸挂',
  plate: '插板胸挂',
  backpack: '背包',
  headset: '耳机',
};

export const SLOT_LABELS = {
  weapon: '主武器',
  sidearm: '副武器',
  helmet: '头盔',
  armor: '防弹衣',
  rig: '胸挂',
  backpack: '背包',
  headset: '耳机',
} as const;

export const LEVEL_LABELS: Record<number, string> = { 1: '轻度', 2: '中度', 3: '重度' };
