import { describe, expect, it } from 'vitest';
import { CHALLENGES } from '../data/challenges';
import { PENALTIES, drawPenalties } from '../data/penalties';
import { STYLES, STYLE_MAP } from '../data/styles';
import { decodeResult, encodeResult, normalizeCodeInput } from './code';
import { HELMET_HEADSET_COMPAT, compatibleHeadsetIds, filterCompatibleHeadsets, isHeadsetCompatible, isMountedHeadset } from './compat';
import { drawLoadout, getStylePools, routeFeasible, validateDraw } from './draw';
import { ITEMS } from './items';
import type { DrawResult } from './types';

function rng32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('dataset and dossiers', () => {
  it('has real item pools and no illegal chest/armor overlap', () => {
    expect(ITEMS.length).toBeGreaterThan(400);
    const ids = new Set(ITEMS.map(i => i.id));
    expect(ids.size).toBe(ITEMS.length);
    const allowedPools = new Set(['weapon', 'sidearm', 'helmet', 'armor', 'rig', 'plate', 'backpack', 'headset']);
    expect(ITEMS.every(i => allowedPools.has(i.pool))).toBe(true);
    expect(ITEMS.filter(i => i.pool === 'plate').length).toBeGreaterThan(0);
    expect(ITEMS.filter(i => i.pool === 'rig').length).toBeGreaterThan(0);
    expect(ITEMS.filter(i => i.pool === 'helmet').length).toBeGreaterThan(0);
  });

  it('every dossier has a feasible route', () => {
    for (const style of STYLES) {
      const ok = style.route === 'any'
        ? routeFeasible(style, 'normal') || routeFeasible(style, 'plate')
        : routeFeasible(style, style.route);
      expect(ok, `${style.name} (${style.id}) should be feasible`).toBe(true);
      if (style.route === 'any') {
        // both routes should be playable for any-route dossiers
        expect(routeFeasible(style, 'normal'), `${style.id} normal`).toBe(true);
        expect(routeFeasible(style, 'plate'), `${style.id} plate`).toBe(true);
      }
    }
  });

  it('has enough original challenges and hidden challenges', () => {
    expect(CHALLENGES.filter(c => !c.hidden).length).toBe(24);
    expect(CHALLENGES.filter(c => c.hidden).length).toBe(12);
    expect(new Set(CHALLENGES.map(c => c.id)).size).toBe(36);
  });

  it('draws only legal items and never mixes plate carrier with body armor', () => {
    for (const style of STYLES) {
      for (let i = 0; i < 150; i++) {
        const result = drawLoadout({ styleId: style.id, rng: rng32(i + 1 + style.id.length) });
        expect(validateDraw(result)).toBe(true);
        if (result.route === 'plate') {
          expect(result.loadout.armor).toBeNull();
          expect(result.loadout.rig.pool).toBe('plate');
        } else {
          expect(result.loadout.armor?.pool).toBe('armor');
          expect(result.loadout.rig.pool).toBe('rig');
          const pools = getStylePools(style, 'normal');
          expect(pools.armor.some(x => x.id === result.loadout.armor?.id)).toBe(true);
        }
      }
    }
  });

  it('encodes and decodes every dossier result', () => {
    for (const style of STYLES) {
      const result = drawLoadout({ styleId: style.id, rng: rng32(42) });
      const code = encodeResult(result);
      expect(code.startsWith('B13-1-')).toBe(true);
      const decoded = decodeResult(code);
      expect(decoded.styleId).toBe(result.styleId);
      expect(decoded.route).toBe(result.route);
      expect(decoded.challengeId).toBe(result.challengeId);
      expect(decoded.loadout.weapon.id).toBe(result.loadout.weapon.id);
      expect(decoded.loadout.armor?.id ?? null).toBe(result.loadout.armor?.id ?? null);
      expect(decoded.loadout.headset?.id ?? null).toBe(result.loadout.headset?.id ?? null);
      expect(normalizeCodeInput(`  ${code}  `)).toBe(code);
      expect(decodeResult(`https://example.test/bunker13/?c=${encodeURIComponent(code)}`).styleId).toBe(result.styleId);
    }
  });

  it('rejects tampered codes', () => {
    const result = drawLoadout({ styleId: 'budget', rng: rng32(7) });
    const code = encodeResult(result);
    const tampered = code.replace(/-N-/, '-P-');
    expect(() => decodeResult(tampered)).toThrow();
    expect(() => decodeResult('B13-1-AAAA-0-N-1,2,3,-1,4,5,6,7-0-DEADBEEF')).toThrow();
  });

  it('supports 雷霆配装: expensive rifle, class-2 armor, optionally no helmet', () => {
    let helmetMissing = 0;
    for (let i = 0; i < 200; i++) {
      const result = drawLoadout({ styleId: 'thunder', rng: rng32(i + 1) });
      expect(validateDraw(result)).toBe(true);
      expect(result.route).toBe('normal');
      expect(result.loadout.weapon.cls).toBe('assault-rifle');
      expect(result.loadout.weapon.tier).toBe(3);
      expect(result.loadout.armor?.armorClass).toBe(2);
      expect(result.loadout.rig.pool).toBe('rig');
      if (result.loadout.helmet === null) helmetMissing++;
    }
    expect(helmetMissing).toBeGreaterThan(0);
    const code = encodeResult(drawLoadout({ styleId: 'thunder', rng: rng32(9) }));
    expect(decodeResult(code).styleId).toBe('thunder');
  });

  it('uses game-data helmet/headset compatibility', () => {
    const headset = (shortName: string) => ITEMS.find(i => i.pool === 'headset' && i.shortName === shortName)!;
    const helmet = (shortName: string) => ITEMS.find(i => i.pool === 'helmet' && i.shortName === shortName)!;
    const altyn = helmet('Altyn');
    const ssh68 = helmet('SSh-68');
    const hardhat = helmet('安全帽');
    const comTac2 = headset('ComTac 2');
    const tep300 = headset('TEP-300');
    const gssh01 = headset('GSSh-01');

    expect(altyn).toBeTruthy();
    expect(ssh68).toBeTruthy();
    expect(hardhat).toBeTruthy();
    expect(isHeadsetCompatible(altyn, comTac2)).toBe(false);
    expect(isHeadsetCompatible(altyn, tep300)).toBe(true);
    expect(isHeadsetCompatible(ssh68, gssh01)).toBe(true);
    expect(isHeadsetCompatible(ssh68, comTac2)).toBe(false);
    expect(isHeadsetCompatible(hardhat, tep300)).toBe(false);
    expect(compatibleHeadsetIds(hardhat.id)).toHaveLength(0);

    const helmets = ITEMS.filter(i => i.pool === 'helmet');
    const headsets = ITEMS.filter(i => i.pool === 'headset');
    expect(Object.keys(HELMET_HEADSET_COMPAT).sort()).toEqual(helmets.map(h => h.id).sort());
    for (const h of helmets) {
      for (const s of headsets) {
        expect(isHeadsetCompatible(h, s)).toBe(compatibleHeadsetIds(h.id).includes(s.id));
      }
    }
  });

  it('mounts helmet headsets only on helmets that accept them', () => {
    const helmets = ITEMS.filter(i => i.pool === 'helmet');
    const exfilHelmets = helmets.filter(h => h.name.includes('Team Wendy EXFIL'));
    const exfilHeadsets = ITEMS.filter(i => i.pool === 'headset' && i.name.includes('TW EXFIL'));
    expect(exfilHeadsets.length).toBeGreaterThan(0);
    for (const headset of exfilHeadsets) {
      expect(isMountedHeadset(headset)).toBe(true);
      const compatible = helmets.filter(h => isHeadsetCompatible(h, headset)).map(h => h.id).sort();
      expect(compatible).toEqual(exfilHelmets.map(h => h.id).sort());
    }

    const rac = ITEMS.find(i => i.pool === 'headset' && i.shortName === 'RAC')!;
    expect(isMountedHeadset(rac)).toBe(true);
    const racHelmets = helmets.filter(h => isHeadsetCompatible(h, rac)).map(h => h.shortName).sort();
    expect(racHelmets).toEqual(['FAST MT', 'FAST MT', 'LZSh', 'TK Fast MT'].sort());
  });

  it('never draws an incompatible helmet/headset pair', () => {
    for (const style of STYLES) {
      for (let i = 0; i < 400; i++) {
        const result = drawLoadout({ styleId: style.id, rng: rng32(i + 1 + style.id.length) });
        expect(validateDraw(result)).toBe(true);
        const { helmet, headset } = result.loadout;
        if (helmet) {
          if (headset) {
            expect(isHeadsetCompatible(helmet, headset)).toBe(true);
          } else {
            const pools = getStylePools(style, result.route);
            expect(filterCompatibleHeadsets(helmet, pools.headset)).toHaveLength(0);
          }
        } else {
          expect(headset).not.toBeNull();
        }
      }
    }
  });

  it('does not draw helmet-mounted headphones when no helmet is worn', () => {
    for (let i = 0; i < 600; i++) {
      const result = drawLoadout({ styleId: 'thunder', rng: rng32(i + 1) });
      if (result.loadout.helmet === null) {
        expect(result.loadout.headset).not.toBeNull();
        expect(isMountedHeadset(result.loadout.headset!)).toBe(false);
      }
    }
  });

  it('round-trips a legal no-headset loadout for a headphone-blocking helmet', () => {
    const style = STYLE_MAP.get('light-recon')!;
    const pools = getStylePools(style, 'normal');
    const hardhat = pools.helmet.find(i => i.shortName === '安全帽');
    expect(hardhat).toBeTruthy();
    if (!hardhat) return;
    expect(filterCompatibleHeadsets(hardhat, pools.headset)).toHaveLength(0);

    const result: DrawResult = {
      styleId: style.id,
      route: 'normal',
      loadout: {
        weapon: pools.weapon[0],
        sidearm: pools.sidearm[0],
        helmet: hardhat,
        armor: pools.armor[0],
        rig: pools.rig[0],
        backpack: pools.backpack[0],
        headset: null,
      },
      challengeId: CHALLENGES[0].id,
    };
    expect(validateDraw(result)).toBe(true);
    const decoded = decodeResult(encodeResult(result));
    expect(decoded.loadout.helmet?.id).toBe(hardhat.id);
    expect(decoded.loadout.headset).toBeNull();
  });

  it('draws distinct failure tickets and includes the OBD ticket', () => {
    expect(PENALTIES.some(p => p.id === 'penalty-obd' && p.scope === 'current')).toBe(true);
    for (let i = 0; i < 50; i++) {
      const picked = drawPenalties(2, rng32(i + 1));
      expect(picked).toHaveLength(2);
      expect(new Set(picked.map(p => p.id)).size).toBe(2);
    }
  });
});
