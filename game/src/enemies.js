// Enemy kinds, relics and potions. Enemy `moves` is an intent pattern the
// combat engine cycles through (with a seeded shuffle of the starting point
// for normal foes; elites and the boss run their pattern in order).
// Move kinds: atk (dmg x hits), block, buff (strength), debuff (weak/vuln
// on the player), brine (poison on the player), summon (boss only).
const E = (id, name, hp, art, hue, moves, tier = 'normal') => ({ id, name, hp, art, hue, moves, tier });
export const ENEMIES = [
  E('crab', 'Rust Crab', [26, 32], 'crab', 18, [
    { kind: 'atk', dmg: 5 }, { kind: 'block', amt: 7 }, { kind: 'atk', dmg: 7 }]),
  E('gull', 'Grave Gull', [20, 25], 'gull', 210, [
    { kind: 'atk', dmg: 4, hits: 2 }, { kind: 'atk', dmg: 7 }, { kind: 'debuff', weak: 1 }]),
  E('jelly', 'Pale Jelly', [24, 30], 'jelly', 280, [
    { kind: 'brine', amt: 2 }, { kind: 'atk', dmg: 5 }, { kind: 'atk', dmg: 6 }]),
  E('drowned', 'Drowned Sailor', [34, 42], 'sailor', 160, [
    { kind: 'atk', dmg: 8 }, { kind: 'atk', dmg: 6 }, { kind: 'buff', str: 2 }]),
  E('eel', 'Glass Eel', [28, 34], 'eel', 190, [
    { kind: 'atk', dmg: 3, hits: 3 }, { kind: 'debuff', vuln: 1 }, { kind: 'atk', dmg: 9 }]),
  E('barnacle', 'Barnacle Brute', [44, 52], 'brute', 90, [
    { kind: 'block', amt: 10 }, { kind: 'atk', dmg: 11 }, { kind: 'atk', dmg: 8 }]),
  E('witch', 'Tide Witch', [30, 36], 'witch', 320, [
    { kind: 'debuff', weak: 2 }, { kind: 'atk', dmg: 9 }, { kind: 'buff', str: 2 }]),
  E('shark', 'Reef Shark', [38, 46], 'shark', 205, [
    { kind: 'atk', dmg: 10 }, { kind: 'atk', dmg: 5, hits: 2 }, { kind: 'atk', dmg: 12 }]),
  E('kraken', 'Young Kraken', [58, 66], 'kraken', 265, [
    { kind: 'atk', dmg: 7, hits: 2 }, { kind: 'debuff', vuln: 2 }, { kind: 'atk', dmg: 14 }], 'elite'),
  E('wreckking', 'Wreck-King', [64, 72], 'king', 45, [
    { kind: 'buff', str: 2 }, { kind: 'atk', dmg: 13 }, { kind: 'block', amt: 12 }, { kind: 'atk', dmg: 6, hits: 2 }], 'elite'),
  E('tidefather', 'The Hollow Tidefather', [132, 132], 'father', 230, [
    { kind: 'atk', dmg: 12 }, { kind: 'debuff', weak: 2, vuln: 1 }, { kind: 'atk', dmg: 6, hits: 3 },
    { kind: 'buff', str: 3 }, { kind: 'atk', dmg: 14 }, { kind: 'block', amt: 14 }], 'boss'),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by map row depth (0 = first rooms, boss handled apart).
export function encounterFor(rng, row, type) {
  if (type === 'boss') return ['tidefather'];
  if (type === 'elite') return [rng.pick(['kraken', 'wreckking'])];
  const early = row === 0 ? [['crab'], ['gull'], ['jelly']] : [['crab'], ['gull', 'gull'], ['jelly'], ['drowned']];
  const mid = [['drowned'], ['eel', 'jelly'], ['witch'], ['shark'], ['crab', 'crab']];
  const late = [['barnacle', 'gull'], ['shark', 'eel'], ['witch', 'jelly'], ['drowned', 'drowned']];
  return [...rng.pick(row <= 1 ? early : row <= 4 ? mid : late)];
}

export const RELICS = [
  { id: 'oilskin', name: 'Oilskin Coat', glyph: '🧥', text: 'Start each combat with 6 Block.' },
  { id: 'brasskey', name: 'Brass Key', glyph: '🗝', text: 'Gain 25% more gold from battles.' },
  { id: 'ember', name: 'Pocket Ember', glyph: '🔥', text: '+1 Energy on the first turn of combat.' },
  { id: 'tidepearl', name: 'Tide Pearl', glyph: '◉', text: 'Draw 1 extra card on the first turn.' },
  { id: 'saltheart', name: 'Salt Heart', glyph: '♥', text: 'Heal 4 HP after each victory. +8 Max HP now.' },
  { id: 'thornshell', name: 'Thorn Shell', glyph: '✿', text: 'Attackers take 3 damage when they hit you.' },
  { id: 'compass', name: 'Broken Compass', glyph: '✦', text: 'Start each combat with 1 Strength.' },
  { id: 'hourglass', name: 'Silt Hourglass', glyph: '⌛', text: 'Every 3rd turn, gain 1 Energy.' },
  { id: 'mirror', name: 'Cracked Mirror', glyph: '◇', text: 'The first Attack each combat deals +6 damage.' },
  { id: 'lantern', name: 'Second Lantern', glyph: '🏮', text: 'Start each combat with 2 Vulnerable on ALL enemies.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'heal', name: 'Warm Broth', glyph: '🍲', text: 'Heal 12 HP.' },
  { id: 'energy', name: 'Storm Draught', glyph: '⚡', text: 'Gain 2 Energy.' },
  { id: 'block', name: 'Stonewater', glyph: '⬢', text: 'Gain 14 Block.' },
  { id: 'strength', name: 'Whaleheart Tonic', glyph: '💪', text: 'Gain 2 Strength.' },
  { id: 'bomb', name: 'Powder Keg', glyph: '💣', text: 'Deal 16 damage to ALL enemies.' },
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
