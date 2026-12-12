// Pure HTML builders: cards, creature art (inline SVG), the room map and
// the top status bar. main.js owns state and wires the click handlers.
import { resolve, cardText } from './cards.js';
import { RELIC_BY_ID, POTION_BY_ID } from './enemies.js';
import { NODE_META, ROWS } from './map.js';
import { intentLabel } from './combat.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHTML(entry, opts = {}) {
  const c = resolve(entry);
  const cls = ['card', c.type.toLowerCase(), c.rarity, opts.cls || '',
    opts.unplayable ? 'unplayable' : '', opts.selected ? 'selected' : ''].join(' ');
  const rot = opts.rot != null ? ` style="--rot:${opts.rot}deg;--lift:${opts.lift || 0}px"` : '';
  return `<div class="${cls}" ${opts.action ? `data-action="${opts.action}" data-idx="${opts.idx}"` : ''}${rot}
    title="${esc(c.name)} — ${esc(cardText(c))}">
    <div class="cost">${c.cost}</div>
    <div class="card-name">${esc(c.name)}</div>
    <div class="card-art"><span>${c.glyph}</span></div>
    <div class="card-type">${c.type} · ${c.rarity}${c.up ? ' · upgraded' : ''}</div>
    <div class="card-text">${esc(cardText(c))}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
  </div>`;
}

// Hand-drawn-ish creature silhouettes: one body path per kind, glowing eyes.
const ART = {
  crab: 'M20 78 Q10 55 32 48 L38 34 Q50 24 62 34 L68 48 Q90 55 80 78 Q66 88 50 86 Q34 88 20 78Z',
  gull: 'M50 18 Q66 30 64 48 L86 40 Q74 58 62 60 Q66 80 50 88 Q34 80 38 60 Q26 58 14 40 L36 48 Q34 30 50 18Z',
  jelly: 'M24 52 Q24 20 50 18 Q76 20 76 52 Q66 44 58 54 Q50 44 42 54 Q34 44 24 52Z',
  sailor: 'M38 88 L40 52 Q30 44 36 30 Q44 18 56 22 Q68 26 64 42 L70 56 L62 88Z',
  eel: 'M12 70 Q34 34 56 52 Q76 68 88 36 L92 62 Q70 92 44 80 Q20 88 12 70Z',
  brute: 'M22 88 L26 44 Q30 22 50 20 Q72 22 76 46 L80 88Z',
  witch: 'M50 8 L66 36 Q78 58 74 88 L26 88 Q22 58 34 36Z',
  shark: 'M8 56 Q34 28 62 34 L84 18 L80 44 Q94 54 80 66 L84 86 L60 70 Q30 78 8 56Z',
  kraken: 'M28 54 Q26 20 50 16 Q74 20 72 54 L80 84 L66 66 L58 88 L50 68 L42 88 L34 66 L20 84Z',
  king: 'M30 88 L34 40 L26 22 L42 32 L50 14 L58 32 L74 22 L66 40 L70 88Z',
  father: 'M50 6 Q78 26 76 54 Q88 72 78 90 L64 74 L54 92 L44 74 L30 90 Q18 68 26 50 Q24 22 50 6Z',
};
export function creatureSVG(art, hue, size = 150) {
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="92" rx="34" ry="5" fill="rgba(0,0,0,.45)"/>
    <path d="${ART[art] || ART.crab}" fill="hsl(${hue} 42% 30%)" stroke="hsl(${hue} 70% 62%)" stroke-width="2.5"/>
    <path d="${ART[art] || ART.crab}" fill="url(#sheen)" opacity=".35"/>
    <circle cx="42" cy="42" r="3.4" fill="#ffd97a"/><circle cx="58" cy="42" r="3.4" fill="#ffd97a"/>
    <path d="M36 35 L47 38 M64 35 L53 38" stroke="hsl(${hue} 70% 70%)" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M40 58 Q50 52 60 58" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="2.6" stroke-linecap="round"/>
    ${art === 'father' ? '<path d="M34 16 L40 2 L48 13 L55 0 L61 13 L69 4 L66 19 Q50 11 34 16Z" fill="#c9a24a" stroke="#8a6a1c" stroke-width="1.6"/>' : ''}
    ${art === 'witch' ? '<path d="M28 30 L50 4 L72 30 Q50 22 28 30Z" fill="#241233" stroke="#b45ae0" stroke-width="2"/>' : ''}
    ${art === 'crab' ? '<circle cx="16" cy="52" r="10" fill="hsl(18 55% 38%)" stroke="hsl(18 70% 62%)" stroke-width="2.4"/><circle cx="84" cy="52" r="10" fill="hsl(18 55% 38%)" stroke="hsl(18 70% 62%)" stroke-width="2.4"/>' : ''}
    <defs><linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
    </linearGradient></defs></svg>`;
}
export const keeperSVG = (size = 170) => `<svg class="creature keeper" width="${size}" height="${size}" viewBox="0 0 100 100">
  <ellipse cx="50" cy="94" rx="30" ry="4.5" fill="rgba(0,0,0,.5)"/>
  <path d="M32 92 L37 48 Q35 26 50 22 Q65 26 63 48 L68 92Z" fill="#1f5c50" stroke="#8fe3c8" stroke-width="2.5"/>
  <path d="M37 48 L50 92 L63 48 L56 44 L50 78 L44 44Z" fill="#17303d" opacity=".65"/>
  <circle cx="50" cy="35" r="9.5" fill="#e8c39a"/>
  <circle cx="46.5" cy="35" r="1.4" fill="#2e2110"/><circle cx="53.5" cy="35" r="1.4" fill="#2e2110"/>
  <path d="M38 31 Q50 15 62 31 L65 23 Q50 8 35 23Z" fill="#7a4a1e" stroke="#c98a3e" stroke-width="1.6"/>
  <line x1="62" y1="52" x2="76" y2="42" stroke="#e8c39a" stroke-width="4" stroke-linecap="round"/>
  <circle cx="79" cy="40" r="15" fill="rgba(255,190,80,.28)"/>
  <rect x="72" y="30" width="14" height="19" rx="3" fill="#3a2c14" stroke="#ffb84d" stroke-width="2"/>
  <circle cx="79" cy="40" r="5" fill="#ffd97a"/></svg>`;

function statusPips(e) {
  const p = [];
  if (e.block) p.push(`<span class="pip block">⬢ ${e.block}</span>`);
  if (e.str) p.push(`<span class="pip str">STR ${e.str}</span>`);
  if (e.vuln) p.push(`<span class="pip vuln">Vuln ${e.vuln}</span>`);
  if (e.weak) p.push(`<span class="pip weak">Weak ${e.weak}</span>`);
  if (e.brine) p.push(`<span class="pip brine">⚗ Brine ${e.brine}</span>`);
  return p.join('');
}
export function enemyHTML(e, idx, targetable) {
  const intent = intentLabel(e);
  const pct = Math.max(0, (e.hp / e.maxHp) * 100);
  const flash = Date.now() - e.hitFlash < 350 ? ' hit' : '';
  return `<div class="enemy ${e.tier}${flash}${e.hp <= 0 ? ' dead' : ''}" data-action="enemy" data-idx="${idx}">
    <div class="intent ${intent.cls}" title="${esc(intent.title)}">${intent.icon} ${intent.text}</div>
    ${creatureSVG(e.art, e.hue, e.tier === 'boss' ? 230 : e.tier === 'elite' ? 185 : 150)}
    <div class="enemy-name">${esc(e.name)}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
      <span>${e.hp} / ${e.maxHp}</span></div>
    <div class="pips">${statusPips(e)}</div>
    ${targetable && e.hp > 0 ? '<div class="target-hint">▼ target</div>' : ''}
  </div>`;
}

export function topBarHTML(S) {
  const relics = S.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.glyph}</span>`;
  }).join('') || '<span class="dim">no relics yet</span>';
  const potions = S.potions.map((id, i) => {
    const p = POTION_BY_ID[id];
    return `<button class="potion" data-action="potion" data-idx="${i}" title="${esc(p.name)}: ${esc(p.text)} (click to use in combat)">${p.glyph}</button>`;
  }).join('');
  return `<header id="topbar">
    <div class="brand">🏮 Tideglass Lantern</div>
    <div class="stat hp">♥ ${S.hp}/${S.maxHp}</div>
    <div class="stat gold">● ${S.gold} gold</div>
    <div class="stat">🂠 Deck ${S.deck.length}</div>
    <div class="stat">Floor ${Math.min(S.floor + 1, ROWS + 1)}/${ROWS + 1}</div>
    <div class="stat seed">seed ${S.seed}</div>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button class="iconbtn" data-action="mute" title="Mute (M)">${S.muted ? '🔇' : '🔊'}</button>
  </header>`;
}

export function mapHTML(S) {
  const W = 860, rowH = 62, H = (ROWS + 1) * rowH + 30;
  const pos = (n) => ({ x: 90 + n.col * 136, y: H - 45 - n.row * rowH });
  const reachable = new Set(S.reachable);
  let edges = '', nodes = '';
  for (const n of [...S.map.rows.flat(), S.map.boss]) {
    const a = pos(n);
    for (const id of n.next) {
      const b = pos(S.map.byId[id]);
      const taken = n.done && S.map.byId[id].done;
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge${taken ? ' taken' : ''}"/>`;
    }
  }
  for (const n of [...S.map.rows.flat(), S.map.boss]) {
    const p = pos(n), meta = NODE_META[n.type];
    const cls = ['node', n.type, n.done ? 'done' : '', reachable.has(n.id) ? 'reachable' : '',
      S.currentNode === n.id ? 'here' : ''].join(' ');
    nodes += `<g class="${cls}" ${reachable.has(n.id) ? `data-action="node" data-idx="${n.id}"` : ''}>
      <circle cx="${p.x}" cy="${p.y}" r="${n.type === 'boss' ? 27 : 21}"/>
      <text x="${p.x}" y="${p.y + 7}" class="node-icon">${meta.icon}</text>
      <text x="${p.x}" y="${p.y + (n.type === 'boss' ? 44 : 36)}" class="node-label">${meta.label}</text></g>`;
  }
  return `<svg id="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Room map">${edges}${nodes}</svg>`;
}
export { statusPips };
