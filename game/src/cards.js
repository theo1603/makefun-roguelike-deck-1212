// Card definitions for Tideglass Lantern. Effects are plain data; combat.js
// interprets them. `up` is the upgraded version's overrides (rest sites).
// Fields: dmg/hits, block, draw, energy, vuln, weak, brine (poison), str,
// heal, aoe, exhaust (card leaves combat), retainBlock, exhaustBonus dmg per
// exhausted card this combat, blockAsDmg, doubleBrine, gold.
const C = (id, name, cost, type, rarity, glyph, text, fx, up = {}) =>
  ({ id, name, cost, type, rarity, glyph, text, fx, up });

export const CARDS = [
  // --- starter deck ---
  C('spark', 'Lantern Spark', 1, 'Attack', 'starter', '✦', 'Deal 7 damage.', { dmg: 7 }, { dmg: 10 }),
  C('ward', 'Salt Ward', 1, 'Skill', 'starter', '⬢', 'Gain 5 Block.', { block: 5 }, { block: 8 }),
  C('flare', 'Flare Up', 1, 'Attack', 'starter', '☀', 'Deal 4 damage. Apply 1 Vulnerable.', { dmg: 4, vuln: 1 }, { dmg: 6, vuln: 2 }),
  // --- common ---
  C('gull', 'Gull Strike', 0, 'Attack', 'common', '⌒', 'Deal 3 damage. Draw 1 card.', { dmg: 3, draw: 1 }, { dmg: 5 }),
  C('net', 'Kelp Net', 1, 'Skill', 'common', '▦', 'Apply 2 Weak. Gain 4 Block.', { weak: 2, block: 4 }, { weak: 3, block: 6 }),
  C('brine', 'Brine Flask', 1, 'Skill', 'common', '🧪', 'Apply 4 Brine.', { brine: 4 }, { brine: 6 }),
  C('tidecut', 'Tide Cut', 1, 'Attack', 'common', '≈', 'Deal 7 damage. If the enemy has Brine, deal 4 more.', { dmg: 7, brineBonus: 4 }, { dmg: 9, brineBonus: 6 }),
  C('shell', 'Shell Guard', 1, 'Skill', 'common', '◍', 'Gain 8 Block. Exhaust.', { block: 8, exhaust: true }, { block: 12 }),
  C('oil', 'Oil the Wick', 0, 'Skill', 'common', '♨', 'Gain 1 Energy. Exhaust.', { energy: 1, exhaust: true }, { energy: 2 }),
  C('chart', 'Read the Chart', 1, 'Skill', 'common', '✧', 'Draw 2 cards.', { draw: 2 }, { draw: 3 }),
  C('anchor', 'Drop Anchor', 2, 'Attack', 'common', '⚓', 'Deal 12 damage.', { dmg: 12 }, { dmg: 16 }),
  C('mist', 'Mist Veil', 1, 'Skill', 'common', '≋', 'Gain 6 Block. Draw 1 card.', { block: 6, draw: 1 }, { block: 9 }),
  C('sting', 'Jelly Sting', 1, 'Attack', 'common', '✿', 'Deal 3 damage twice. Apply 2 Brine.', { dmg: 3, hits: 2, brine: 2 }, { dmg: 4, brine: 3 }),
  C('sweep', 'Breakwater Sweep', 1, 'Attack', 'common', '⌇', 'Deal 5 damage to ALL enemies.', { dmg: 5, aoe: true }, { dmg: 8 }),
  // --- uncommon ---
  C('harpoon', 'Harpoon Throw', 2, 'Attack', 'uncommon', '➹', 'Deal 10 damage. Apply 2 Vulnerable.', { dmg: 10, vuln: 2 }, { dmg: 14, vuln: 3 }),
  C('beacon', 'Beacon Heart', 1, 'Power', 'uncommon', '♥', 'Gain 2 Strength.', { str: 2 }, { str: 3 }),
  C('stillwater', 'Stillwater', 2, 'Skill', 'uncommon', '◎', 'Gain 11 Block. Your Block is retained next turn.', { block: 11, retainBlock: true }, { block: 15 }),
  C(' undertow'.trim(), 'Undertow', 1, 'Attack', 'uncommon', '↺', 'Deal 6 damage. Gain 1 Energy.', { dmg: 6, energy: 1 }, { dmg: 9 }),
  C('corrode', 'Corroding Tide', 2, 'Skill', 'uncommon', '♒', 'Apply 3 Brine to ALL enemies.', { brine: 3, aoe: true }, { brine: 5 }),
  C('secondwind', 'Second Wind', 1, 'Skill', 'uncommon', '❋', 'Heal 4 HP. Draw 1 card. Exhaust.', { heal: 4, draw: 1, exhaust: true }, { heal: 7 }),
  C('mirror', 'Tideglass Mirror', 1, 'Skill', 'uncommon', '◇', 'Deal damage equal to your Block.', { blockAsDmg: true }, { blockAsDmg: true, draw: 1 }),
  C('ashfall', 'Ashfall', 1, 'Attack', 'uncommon', '✺', 'Deal 5 damage, +3 for each card Exhausted this combat.', { dmg: 5, exhaustBonus: 3 }, { dmg: 7, exhaustBonus: 4 }),
  C('lure', 'Angler’s Lure', 1, 'Skill', 'uncommon', '☾', 'Apply 2 Vulnerable and 2 Weak to ALL enemies. Exhaust.', { vuln: 2, weak: 2, aoe: true, exhaust: true }, { vuln: 3, weak: 3 }),
  C('quickstep', 'Quickstep', 0, 'Skill', 'uncommon', '➤', 'Draw 2 cards. Exhaust.', { draw: 2, exhaust: true }, { draw: 3 }),
  // --- rare ---
  C('sunkenbell', 'Sunken Bell', 3, 'Attack', 'rare', '♫', 'Deal 18 damage to ALL enemies. Apply 2 Weak to ALL.', { dmg: 18, aoe: true, weak: 2 }, { dmg: 24 }),
  C('drown', 'Drown the Dark', 2, 'Skill', 'rare', '☂', 'Double an enemy’s Brine. Exhaust.', { doubleBrine: true, exhaust: true }, { doubleBrine: true, exhaust: false }),
  C('keeper', 'Keeper’s Resolve', 2, 'Power', 'rare', '♜', 'Gain 3 Strength. Heal 6 HP.', { str: 3, heal: 6 }, { str: 4, heal: 9 }),
  C('glassstorm', 'Glass Storm', 2, 'Attack', 'rare', '✸', 'Deal 4 damage 4 times.', { dmg: 4, hits: 4 }, { dmg: 5 }),
  C('lighthouse', 'Light the Tower', 3, 'Power', 'rare', '♖', 'Gain 2 Energy now and draw 3 cards.', { energy: 2, draw: 3 }, { cost: 2 }),
  C('golden', 'Golden Salvage', 1, 'Attack', 'rare', '⚖', 'Deal 8 damage. Gain 15 gold.', { dmg: 8, gold: 15 }, { dmg: 11, gold: 25 }),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['spark', 'spark', 'spark', 'spark', 'ward', 'ward', 'ward', 'ward', 'flare', 'chart'];
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter').map((c) => c.id);

// A deck entry is {id, up}; resolve() merges base + upgrade overrides.
export function resolve(entry) {
  const base = CARD_BY_ID[entry.id];
  if (!entry.up) return { ...base, fx: { ...base.fx }, up: false };
  const { cost, ...fxUp } = base.up;
  return { ...base, cost: cost ?? base.cost, fx: { ...base.fx, ...fxUp }, up: true, name: base.name + '+' };
}
export function cardText(card) {
  // Re-derive numbers for upgraded cards from fx so text never lies.
  const f = card.fx, parts = [];
  if (f.dmg) parts.push(`Deal ${f.dmg} damage${f.hits > 1 ? ` ${f.hits} times` : ''}${f.aoe ? ' to ALL enemies' : ''}.`);
  if (f.brineBonus) parts.push(`+${f.brineBonus} if the enemy has Brine.`);
  if (f.exhaustBonus) parts.push(`+${f.exhaustBonus} per card Exhausted this combat.`);
  if (f.blockAsDmg) parts.push('Deal damage equal to your Block.');
  if (f.block) parts.push(`Gain ${f.block} Block.`);
  if (f.retainBlock) parts.push('Block is retained next turn.');
  if (f.vuln) parts.push(`Apply ${f.vuln} Vulnerable${f.aoe && !f.dmg ? ' to ALL' : ''}.`);
  if (f.weak) parts.push(`Apply ${f.weak} Weak${f.aoe ? ' to ALL' : ''}.`);
  if (f.brine) parts.push(`Apply ${f.brine} Brine${f.aoe ? ' to ALL enemies' : ''}.`);
  if (f.doubleBrine) parts.push('Double an enemy’s Brine.');
  if (f.str) parts.push(`Gain ${f.str} Strength.`);
  if (f.energy) parts.push(`Gain ${f.energy} Energy.`);
  if (f.draw) parts.push(`Draw ${f.draw} card${f.draw > 1 ? 's' : ''}.`);
  if (f.heal) parts.push(`Heal ${f.heal} HP.`);
  if (f.gold) parts.push(`Gain ${f.gold} gold.`);
  if (f.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
export const needsTarget = (card) => {
  const f = card.fx;
  return !f.aoe && Boolean(f.dmg || f.vuln || f.weak || f.brine || f.doubleBrine || f.blockAsDmg);
};
