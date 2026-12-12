// Seeded RNG (mulberry32): one stream per run so ?seed= reproduces a run.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const a2 = [...arr];
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    sample(arr, n) { return this.shuffle(arr).slice(0, n); },
  };
}
export const seedFromUrl = () => {
  const s = new URLSearchParams(location.search).get('seed');
  const n = s === null ? Math.floor(Math.random() * 900000) + 1000 : Number(s);
  return Number.isFinite(n) ? Math.abs(Math.floor(n)) : 1;
};
