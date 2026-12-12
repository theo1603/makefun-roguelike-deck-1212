// Branching room map: 8 rows of rooms, then the boss. Each node links to
// 1–2 nodes in the next row near its column, so paths genuinely diverge.
export const ROWS = 8;
export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle' },
  elite: { icon: '☠', label: 'Elite' },
  rest: { icon: '♨', label: 'Rest' },
  shop: { icon: '⚖', label: 'Tide Market' },
  event: { icon: '?', label: 'Strange Tide' },
  treasure: { icon: '✦', label: 'Treasure' },
  boss: { icon: '♛', label: 'Tidefather' },
};

function roomType(rng, row) {
  if (row === 0) return 'battle';
  if (row === ROWS - 1) return rng.chance(0.6) ? 'rest' : 'shop'; // breather before boss
  if (row === 3) return rng.pick(['treasure', 'event', 'battle', 'shop']);
  const roll = rng.next();
  if (roll < 0.48) return 'battle';
  if (roll < 0.56) return row >= 2 ? 'elite' : 'battle';
  if (roll < 0.68) return 'event';
  if (roll < 0.79) return 'rest';
  if (roll < 0.92) return 'shop';
  return 'treasure';
}

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const count = r === 0 ? 3 : rng.int(3, 4);
    const cols = rng.sample([0, 1, 2, 3, 4, 5], count).sort((a, b) => a - b);
    rows.push(cols.map((col, i) => ({
      id: `${r}-${i}`, row: r, col, type: roomType(rng, r), next: [], done: false,
    })));
  }
  // Guarantee at least one rest and one shop somewhere mid-map.
  const flat = rows.slice(1, ROWS - 1).flat();
  if (!flat.some((n) => n.type === 'rest')) rng.pick(flat).type = 'rest';
  if (!flat.some((n) => n.type === 'shop')) rng.pick(flat.filter((n) => n.type === 'battle')).type = 'shop';
  // Cap duplicate markets and guarantee elites worth fearing.
  const shops = flat.filter((n) => n.type === 'shop');
  shops.slice(2).forEach((n, i) => { n.type = i % 2 ? 'event' : 'battle'; });
  const elitePool = rows.slice(2, ROWS - 1).flat().filter((n) => n.type === 'battle');
  let elites = flat.filter((n) => n.type === 'elite').length;
  while (elites < 2 && elitePool.length) { rng.pick(elitePool).type = 'elite'; elites++; }
  const boss = { id: 'boss', row: ROWS, col: 2.5, type: 'boss', next: [], done: false };
  for (let r = 0; r < ROWS; r++) {
    const nextRow = r === ROWS - 1 ? [boss] : rows[r + 1];
    for (const node of rows[r]) {
      const near = nextRow.filter((n) => Math.abs(n.col - node.col) <= 2);
      const targets = near.length ? near : [nextRow.reduce((a, b) =>
        Math.abs(b.col - node.col) < Math.abs(a.col - node.col) ? b : a)];
      node.next = rng.sample(targets, Math.min(targets.length, rng.chance(0.55) ? 2 : 1)).map((n) => n.id);
    }
    // No orphan rooms: every next-row node gets at least one incoming edge.
    for (const n of nextRow) {
      if (!rows[r].some((m) => m.next.includes(n.id))) {
        const from = rows[r].reduce((a, b) => Math.abs(b.col - n.col) < Math.abs(a.col - n.col) ? b : a);
        from.next.push(n.id);
      }
    }
  }
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map((n) => [n.id, n])) };
}
