#!/usr/bin/env node
/**
 * Build the helmet → compatible-headset map from current Tarkov item data.
 *
 * Usage:
 *   node scripts/build-compat.mjs                 # fetch json.tarkov.dev/regular/items
 *   node scripts/build-compat.mjs _tmp/items.json  # use a cached API response
 *
 * Compatibility follows the game's equipment-conflict rules:
 * - a helmet may block the headphone slot (blocksHeadphones / BlocksEarpiece)
 * - either item may list the other in ConflictingItems
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const APP_ITEMS = JSON.parse(await fs.readFile(path.join(root, 'src/data/items.json'), 'utf8'));
const HELMETS = APP_ITEMS.filter(i => i.pool === 'helmet');
const HEADSETS = APP_ITEMS.filter(i => i.pool === 'headset');

async function loadGameData() {
  const input = process.argv[2];
  if (input) {
    return JSON.parse(await fs.readFile(path.resolve(root, input), 'utf8'));
  }
  const response = await fetch('https://json.tarkov.dev/regular/items');
  if (!response.ok) throw new Error(`json.tarkov.dev returned ${response.status}`);
  return response.json();
}

const payload = await loadGameData();
const gameItems = payload.data.items;
const gameItem = item => gameItems[item.id] || {};

function conflicts(a, b) {
  return (gameItem(a).conflictingItems || []).includes(b.id)
    || (gameItem(b).conflictingItems || []).includes(a.id);
}

function blocksHeadsets(helmet) {
  const game = gameItem(helmet);
  return !!game.blocksHeadphones || !!game.properties?.blocksHeadset;
}

const helmets = {};
let compatiblePairs = 0;

for (const helmet of HELMETS) {
  if (!gameItem(helmet).id) throw new Error(`Helmet missing from game data: ${helmet.id}`);
  const compatible = [];
  for (const headset of HEADSETS) {
    if (!gameItem(headset).id) throw new Error(`Headset missing from game data: ${headset.id}`);
    if (!blocksHeadsets(helmet) && !conflicts(helmet, headset)) {
      compatible.push(headset.id);
      compatiblePairs++;
    }
  }
  helmets[helmet.id] = compatible;
}

const gameDataUpdated = [...HELMETS, ...HEADSETS]
  .map(item => gameItem(item).updated)
  .filter(Boolean)
  .sort()
  .at(-1) || null;

const output = {
  source: 'https://json.tarkov.dev/regular/items',
  capturedAt: new Date().toISOString(),
  gameDataUpdated,
  note: 'Helmet ID → headset IDs that can be equipped together (ConflictingItems in both directions, plus headphone-slot blocking).',
  helmets,
};

await fs.writeFile(
  path.join(root, 'src/data/compat.json'),
  `${JSON.stringify(output, null, 2)}\n`,
  'utf8',
);

console.log(`${HELMETS.length} helmets, ${HEADSETS.length} headsets, ${compatiblePairs} compatible pairs`);
console.log('wrote src/data/compat.json');
