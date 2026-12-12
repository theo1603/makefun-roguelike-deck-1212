// Tideglass Lantern — boot, run state, screens and input.
// A roguelike deckbuilder: climb a branching map of flooded rooms, fight
// turn-based card battles against telegraphed enemy intents, draft rewards,
// and relight the tower by defeating the Hollow Tidefather.
import { makeRng, seedFromUrl } from './rng.js';
import { CARD_BY_ID, STARTER_DECK, REWARD_POOL, resolve, needsTarget } from './cards.js';
import { encounterFor, RELICS, RELIC_BY_ID, POTIONS, POTION_BY_ID } from './enemies.js';
import { generateMap, NODE_META } from './map.js';
import { startCombat, playCard, endTurn, usePotion, float } from './combat.js';
import { cardHTML, enemyHTML, keeperSVG, topBarHTML, mapHTML, statusPips, esc } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const app = document.getElementById('app');
let S = null;

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'start', hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: ['heal'], map: generateMap(rng),
    floor: 0, currentNode: null, reachable: [], combat: null,
    selected: null, reward: null, shop: null, event: null, treasure: null,
    log: [], floaters: [], muted: false, transitioning: false,
    stats: { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, rooms: 0, elites: 0 },
  };
}
const has = (r) => S.relics.includes(r);
function gainRelic(id) {
  if (!id || has(id)) return null;
  S.relics.push(id);
  if (id === 'saltheart') { S.maxHp += 8; S.hp += 8; }
  return RELIC_BY_ID[id];
}
const unownedRelics = () => RELICS.filter((r) => !has(r.id)).map((r) => r.id);
function draftCards(n) {
  const out = [];
  while (out.length < n) {
    const roll = S.rng.next();
    const rarity = roll < 0.58 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const pool = REWARD_POOL.filter((id) => CARD_BY_ID[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(S.rng.pick(pool));
  }
  return out;
}
function gainPotion() {
  if (S.potions.length >= 3) return null;
  const id = S.rng.pick(POTIONS).id;
  S.potions.push(id);
  return POTION_BY_ID[id];
}

/* ---------------- room flow ---------------- */
function enterNode(id) {
  const node = S.map.byId[id];
  if (!node || !S.reachable.includes(id)) return;
  node.done = true;
  S.currentNode = id;
  S.floor = node.row;
  S.stats.rooms++;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    if (node.type === 'elite') S.stats.elites++;
    startCombat(S, encounterFor(S.rng, node.row, node.type), node.type, node.row);
    S.screen = 'combat';
  } else if (node.type === 'rest') S.screen = 'rest';
  else if (node.type === 'shop') { makeShop(); S.screen = 'shop'; }
  else if (node.type === 'event') { makeEvent(); S.screen = 'event'; }
  else if (node.type === 'treasure') {
    const relic = gainRelic(S.rng.pick(unownedRelics()));
    const gold = S.rng.int(35, 70);
    S.gold += gold; S.stats.goldEarned += gold;
    S.treasure = { relic, gold };
    S.screen = 'treasure'; sfx.gold();
  }
  render();
}
function backToMap() {
  const node = S.map.byId[S.currentNode];
  S.reachable = node ? [...node.next] : S.map.rows[0].map((n) => n.id);
  S.combat = null; S.selected = null; S.reward = null;
  S.screen = 'map';
  render();
}
function combatWon() {
  const c = S.combat;
  if (has('saltheart')) S.hp = Math.min(S.maxHp, S.hp + 4);
  if (c.type === 'boss') {
    S.screen = 'win'; sfx.win(); render(); return;
  }
  let gold = c.type === 'elite' ? S.rng.int(55, 85) : S.rng.int(18, 38);
  if (has('brasskey')) gold = Math.round(gold * 1.25);
  S.gold += gold; S.stats.goldEarned += gold;
  S.reward = {
    gold, cards: draftCards(3),
    potion: S.rng.chance(0.4) ? gainPotion() : null,
    relic: c.type === 'elite' ? gainRelic(S.rng.pick(unownedRelics())) : null,
    elite: c.type === 'elite',
  };
  S.screen = 'reward'; sfx.gold(); render();
}
function afterCombatAction() {
  render();
  if (S.combat?.over && !S.transitioning) {
    S.transitioning = true;
    setTimeout(() => {
      S.transitioning = false;
      if (S.combat?.over === 'win') combatWon();
      else if (S.combat?.over === 'lose') { S.screen = 'over'; sfx.death(); render(); }
    }, 950);
  }
}

/* ---------------- shop / events ---------------- */
function makeShop() {
  const price = { common: 48, uncommon: 72, rare: 115 };
  S.shop = {
    cards: draftCards(3).map((id) => ({ id, price: price[CARD_BY_ID[id].rarity] + S.rng.int(-6, 10), sold: false })),
    relic: unownedRelics().length ? { id: S.rng.pick(unownedRelics()), price: 145, sold: false } : null,
    potion: { id: S.rng.pick(POTIONS).id, price: 42, sold: false },
    removePrice: 55,
  };
}
const EVENTS = [
  { id: 'shrine', title: 'Shrine of the Ninth Wave', art: '⛩',
    text: 'A barnacled shrine hums below the waterline. Offer blood, and something old may answer.',
    choices: [
      { label: 'Offer 8 HP', sub: 'Gain a random relic.', apply: () => { S.hp = Math.max(1, S.hp - 8); const r = gainRelic(S.rng.pick(unownedRelics())); return r ? `The shrine gives up the ${r.name}.` : 'The shrine is empty.'; } },
      { label: 'Walk away', sub: 'Nothing happens.', apply: () => 'You keep your blood. The humming fades.' }] },
  { id: 'wreck', title: 'A Fresh Wreck', art: '⚓',
    text: 'A smuggler’s skiff, still warm. Crates bob in the hold — and something moves beneath them.',
    choices: [
      { label: 'Loot the crates', sub: 'Gain 70 gold, lose 6 HP to the thing below.', apply: () => { S.gold += 70; S.stats.goldEarned += 70; S.hp = Math.max(1, S.hp - 6); return 'Gold, and teeth marks. Fair trade.'; } },
      { label: 'Take the chart instead', sub: 'Add a random uncommon card to your deck.', apply: () => { const id = draftCards(3).find((c) => CARD_BY_ID[c].rarity !== 'common') || 'chart'; S.deck.push({ id, up: false }); return `You pocket ${CARD_BY_ID[id].name}.`; } }] },
  { id: 'hermit', title: 'The Hermit of Low Water', art: '☾',
    text: 'An old keeper tends a fire that burns blue. “Sit,” she says. “Or let me mend that deck of yours.”',
    choices: [
      { label: 'Sit by the fire', sub: 'Heal 18 HP.', apply: () => { S.hp = Math.min(S.maxHp, S.hp + 18); return 'Warmth, for once.'; } },
      { label: 'Mend my deck', sub: 'Upgrade a random card.', apply: () => { const c = S.rng.pick(S.deck.filter((d) => !d.up)); if (c) c.up = true; return c ? `${CARD_BY_ID[c.id].name} shines brighter now.` : 'Nothing left to mend.'; } }] },
  { id: 'fountain', title: 'Fountain of Salt and Stars', art: '✧',
    text: 'The water tastes of lightning. Keepers swear it lengthens a life — or ends the ache in one.',
    choices: [
      { label: 'Drink deep', sub: '+6 Max HP.', apply: () => { S.maxHp += 6; S.hp += 6; return 'Your heart beats slower, stronger.'; } },
      { label: 'Wash your wounds', sub: 'Heal to full HP.', apply: () => { S.hp = S.maxHp; return 'Every cut closes like a mouth.'; } }] },
];
function makeEvent() { S.event = { ...S.rng.pick(EVENTS), result: null }; }

/* ---------------- screens ---------------- */
function startHTML() {
  return `<div class="screen">
    <div style="font-size:54px">🏮</div>
    <h1 class="title">Tideglass Lantern</h1>
    <p class="subtitle">The coast drowned, the light went out, and the Hollow Tidefather
    moved into the tower. You are the last lantern-keeper. Climb nine floors of flooded
    rooms, build your deck from what the tide gives back, and relight the tower — or join
    the drowned.</p>
    <div class="row">${['spark', 'ward', 'flare', 'chart'].map((id) => cardHTML({ id, up: false })).join('')}</div>
    <button class="bigbtn" data-action="begin">Begin the climb</button>
    <p class="howto">Your starting deck: 4× Lantern Spark, 4× Salt Ward, Flare Up, Read the Chart.<br>
    Click cards or press <kbd>1</kbd>–<kbd>9</kbd> · <kbd>E</kbd> end turn · <kbd>M</kbd> mute ·
    enemy intents show exactly what they will do. Seed ${S.seed} — add <kbd>?seed=42</kbd> to replay a run.</p>
  </div>`;
}
function mapHTMLScreen() {
  const legend = Object.values(NODE_META).map((m) => `<span>${m.icon} ${m.label}</span>`).join('');
  return `<div class="screen" style="justify-content:flex-start">
    <h2>Choose your next room</h2>
    ${mapHTML(S)}
    <div class="legend">${legend}</div>
  </div>`;
}
function combatHTML() {
  const c = S.combat;
  const aliveCount = c.enemies.filter((e) => e.hp > 0).length;
  const hand = c.hand.map((entry, i) => {
    const card = resolve(entry);
    const n = c.hand.length;
    return cardHTML(entry, {
      action: 'card', idx: i, key: i + 1, cls: 'inhand',
      rot: (i - (n - 1) / 2) * 3.2, lift: Math.abs(i - (n - 1) / 2) * 7,
      unplayable: card.cost > c.energy, selected: S.selected === i,
    });
  }).join('');
  const floaters = S.floaters.map((f, i) => {
    let left = 13;
    if (f.target.startsWith('e')) {
      const idx = Number(f.target.slice(1)), n = c.enemies.length;
      left = 38 + (n === 1 ? 24 : idx * (48 / Math.max(1, n - 1)));
    }
    return `<div class="floater ${f.cls}" style="left:${left}%;top:${30 + (i % 3) * 7}%">${esc(f.text)}</div>`;
  }).join('');
  return `<div id="combat">
    <div id="log">${S.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    ${floaters}
    <div id="arena">
      <div id="player-side">
        ${keeperSVG(165)}
        <div class="player-name">The Lantern-Keeper</div>
        <div class="hpbar player"><div class="hpfill" style="width:${(S.hp / S.maxHp) * 100}%"></div><span>${S.hp} / ${S.maxHp}</span></div>
        <div class="pips">${statusPips({ block: c.block, str: c.str, vuln: c.vuln, weak: c.weak, brine: c.brine })}</div>
      </div>
      <div id="enemies">${c.enemies.map((e, i) => enemyHTML(e, i, S.selected !== null)).join('')}</div>
    </div>
    <div id="handbar">
      <div class="pile draw" title="Draw pile"><span>🂠 Draw</span><b>${c.draw.length}</b></div>
      <div id="energy" title="Energy: spend it to play cards"><b>${c.energy}</b><span>ENERGY</span></div>
      <div id="hand">${hand || '<p class="dim" style="padding-bottom:60px">No cards in hand — end your turn.</p>'}</div>
      <button class="bigbtn" id="endturn" data-action="endturn" ${c.over ? 'disabled' : ''}>End Turn ⏎</button>
      <div class="pile discard" title="Discard pile"><span>Discard</span><b>${c.discard.length}</b></div>
    </div>
    ${S.selected !== null ? '<div style="text-align:center;padding-bottom:8px;color:#ffd97a;font-weight:bold">Choose a target enemy (Esc to cancel)</div>' : ''}
    <span class="dim" style="position:absolute;right:16px;top:8px">Turn ${c.turn} · ${aliveCount} foe${aliveCount === 1 ? '' : 's'} standing · Exhausted ${c.exhaustPile.length}</span>
  </div>`;
}
function rewardHTML() {
  const r = S.reward;
  return `<div class="screen">
    <h2>${r.elite ? 'Elite slain!' : 'Victory!'}</h2>
    <p class="subtitle">The tide gives back: <b style="color:#ffd97a">● ${r.gold} gold</b>
      ${r.potion ? ` · ${r.potion.glyph} ${esc(r.potion.name)}` : ''}
      ${r.relic ? ` · ${r.relic.glyph} <b>${esc(r.relic.name)}</b> — ${esc(r.relic.text)}` : ''}</p>
    <p style="font-size:19px">Choose a card for your deck (${S.deck.length} cards):</p>
    <div class="row">${r.cards.map((id, i) => `<div>${cardHTML({ id, up: false }, { action: 'reward-card', idx: i, cls: 'pickable' })}</div>`).join('')}</div>
    <button class="btn" data-action="reward-skip">Skip — keep the deck lean</button>
  </div>`;
}
function restHTML() {
  const heal = Math.round(S.maxHp * 0.3);
  return `<div class="screen"><div style="font-size:52px">♨</div><h2>A dry landing</h2>
    <p class="subtitle">Someone left a brazier burning above the waterline. Rest, or work on your deck by lantern-light.</p>
    <div class="row">
      <button class="btn choice" data-action="rest-heal"><b>Rest</b><br>Heal ${heal} HP (30% of max). You are at ${S.hp}/${S.maxHp}.</button>
      <button class="btn choice" data-action="rest-upgrade"><b>Smith</b><br>Upgrade a card in your deck — stronger numbers, same cost.</button>
    </div></div>`;
}
function deckPickHTML(title, action, filter) {
  const entries = S.deck.map((d, i) => [d, i]).filter(([d]) => filter(d));
  return `<div class="screen" style="justify-content:flex-start;overflow-y:auto">
    <h2>${title}</h2>
    <div class="decklist">${entries.map(([d, i]) => cardHTML(d, { action, idx: i, cls: 'pickable' })).join('') || '<p>No eligible cards.</p>'}</div>
    <button class="btn" data-action="back">Back</button></div>`;
}
function shopHTML() {
  const sh = S.shop;
  const item = (inner, price, action, idx, sold) => `<div style="text-align:center;${sold ? 'opacity:.35' : ''}">${inner}
    <div class="price">● ${price}</div>
    <button class="btn" data-action="${action}" data-idx="${idx}" ${sold || S.gold < price ? 'disabled' : ''}>${sold ? 'Sold' : 'Buy'}</button></div>`;
  return `<div class="screen" style="justify-content:flex-start;overflow-y:auto">
    <h2>⚖ The Tide Market</h2>
    <p class="subtitle">“Everything the sea took, I sell back.” You have <b style="color:#ffd97a">● ${S.gold} gold</b>.</p>
    <div class="row">${sh.cards.map((c, i) => item(cardHTML({ id: c.id, up: false }), c.price, 'buy-card', i, c.sold)).join('')}</div>
    <div class="row">
      ${sh.relic ? item(`<div class="panel" style="width:230px"><div style="font-size:40px">${RELIC_BY_ID[sh.relic.id].glyph}</div><b>${esc(RELIC_BY_ID[sh.relic.id].name)}</b><br>${esc(RELIC_BY_ID[sh.relic.id].text)}</div>`, sh.relic.price, 'buy-relic', 0, sh.relic.sold) : ''}
      ${item(`<div class="panel" style="width:230px"><div style="font-size:40px">${POTION_BY_ID[sh.potion.id].glyph}</div><b>${esc(POTION_BY_ID[sh.potion.id].name)}</b><br>${esc(POTION_BY_ID[sh.potion.id].text)}</div>`, sh.potion.price, 'buy-potion', 0, sh.potion.sold)}
      <div style="text-align:center"><div class="panel" style="width:230px"><div style="font-size:40px">🔥</div><b>Card Removal</b><br>Burn one card out of your deck forever.</div>
      <div class="price">● ${sh.removePrice}</div>
      <button class="btn" data-action="shop-remove" ${S.gold < sh.removePrice ? 'disabled' : ''}>Remove a card</button></div>
    </div>
    <button class="bigbtn" data-action="leave">Leave the market</button></div>`;
}
function eventHTML() {
  const ev = S.event;
  return `<div class="screen"><div style="font-size:56px">${ev.art}</div><h2>${esc(ev.title)}</h2>
    <p class="subtitle">${esc(ev.text)}</p>
    ${ev.result ? `<p class="subtitle" style="color:#ffd97a">${esc(ev.result)}</p>
      <button class="bigbtn" data-action="leave">Climb on</button>`
    : `<div class="row">${ev.choices.map((ch, i) => `<button class="btn choice" data-action="event-choice" data-idx="${i}"><b>${esc(ch.label)}</b><br>${esc(ch.sub)}</button>`).join('')}</div>`}
  </div>`;
}
function treasureHTML() {
  const t = S.treasure;
  return `<div class="screen"><div style="font-size:58px">✦</div><h2>Sunken treasure</h2>
    <p class="subtitle">A strongbox, miraculously dry. Inside: <b style="color:#ffd97a">● ${t.gold} gold</b>
    ${t.relic ? ` and the ${t.relic.glyph} <b>${esc(t.relic.name)}</b> — ${esc(t.relic.text)}` : ''}.</p>
    <button class="bigbtn" data-action="leave">Take it and climb</button></div>`;
}
function endHTML(won) {
  const st = S.stats;
  const score = st.rooms * 40 + st.kills * 25 + st.elites * 120 + (won ? 600 + S.hp * 4 : 0) + S.gold;
  return `<div class="screen">
    <div style="font-size:60px">${won ? '🏮' : '🌊'}</div>
    <h1 class="title" style="font-size:52px">${won ? 'The tower is lit!' : 'The tide takes another keeper'}</h1>
    <p class="subtitle">${won
      ? 'The Hollow Tidefather unravels into foam. One by one, windows along the drowned coast answer your light.'
      : `You fell on floor ${S.floor + 1}. Somewhere above, the lantern you carried still burns — for the next keeper.`}</p>
    <div class="panel stats-grid">
      <span>Floors climbed</span><b>${S.floor + 1} / 9</b>
      <span>Rooms entered</span><b>${st.rooms}</b>
      <span>Foes sunk</span><b>${st.kills}</b>
      <span>Elites slain</span><b>${st.elites}</b>
      <span>Cards played</span><b>${st.cardsPlayed}</b>
      <span>Deck size</span><b>${S.deck.length}</b>
      <span>Relics</span><b>${S.relics.length}</b>
      <span>Gold earned</span><b>${st.goldEarned}</b>
      <span>Score</span><b>${score}</b>
    </div>
    <button class="bigbtn" data-action="restart">New run (new seed)</button>
  </div>`;
}

function render() {
  S.muted = isMuted();
  const body = {
    start: startHTML, map: mapHTMLScreen, combat: combatHTML, reward: rewardHTML,
    rest: restHTML, shop: shopHTML, event: eventHTML, treasure: treasureHTML,
    upgrade: () => deckPickHTML('Upgrade which card?', 'upgrade-card', (d) => !d.up),
    remove: () => deckPickHTML('Burn which card out of your deck?', 'remove-card', () => true),
    win: () => endHTML(true), over: () => endHTML(false),
  }[S.screen]();
  app.innerHTML = topBarHTML(S) + body;
  if (S.floaters.length) setTimeout(() => { S.floaters = []; }, 1300);
}

/* ---------------- input ---------------- */
function tryPlayCard(i) {
  const c = S.combat;
  if (!c || c.over || S.transitioning) return;
  const entry = c.hand[i];
  if (!entry) return;
  const card = resolve(entry);
  if (card.cost > c.energy) { S.log.push('Not enough Energy for that.'); render(); return; }
  const aliveIdx = c.enemies.map((e, j) => [e, j]).filter(([e]) => e.hp > 0).map(([, j]) => j);
  if (needsTarget(card) && aliveIdx.length > 1) {
    S.selected = S.selected === i ? null : i;
    sfx.click(); render(); return;
  }
  S.selected = null;
  if (playCard(S, i, aliveIdx[0])) afterCombatAction();
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, idx = el.dataset.idx;
  if (a === 'mute') { toggleMute(); render(); }
  else if (a === 'begin') { S.reachable = S.map.rows[0].map((n) => n.id); S.screen = 'map'; sfx.buff(); render(); }
  else if (a === 'restart') { S = newRun(Math.floor(Math.random() * 900000) + 1000); S.screen = 'start'; render(); }
  else if (a === 'node') enterNode(idx);
  else if (a === 'card') tryPlayCard(Number(idx));
  else if (a === 'enemy') {
    if (S.selected !== null && S.combat && !S.combat.over) {
      const sel = S.selected; S.selected = null;
      if (playCard(S, sel, Number(idx))) afterCombatAction();
    }
  }
  else if (a === 'endturn') { S.selected = null; endTurn(S); afterCombatAction(); }
  else if (a === 'potion') { if (S.screen === 'combat' && usePotion(S, Number(idx))) afterCombatAction(); }
  else if (a === 'reward-card') { S.deck.push({ id: S.reward.cards[Number(idx)], up: false }); sfx.card(); backToMap(); }
  else if (a === 'reward-skip' || a === 'leave') backToMap();
  else if (a === 'rest-heal') { S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3)); sfx.buff(); backToMap(); }
  else if (a === 'rest-upgrade') { S.screen = 'upgrade'; render(); }
  else if (a === 'upgrade-card') { S.deck[Number(idx)].up = true; sfx.buff(); backToMap(); }
  else if (a === 'back') { S.screen = S.shop && S.currentNode && S.map.byId[S.currentNode].type === 'shop' ? 'shop' : 'rest'; render(); }
  else if (a === 'buy-card') { const c = S.shop.cards[Number(idx)]; S.gold -= c.price; c.sold = true; S.deck.push({ id: c.id, up: false }); sfx.gold(); render(); }
  else if (a === 'buy-relic') { S.gold -= S.shop.relic.price; S.shop.relic.sold = true; gainRelic(S.shop.relic.id); sfx.gold(); render(); }
  else if (a === 'buy-potion') { if (S.potions.length < 3) { S.gold -= S.shop.potion.price; S.shop.potion.sold = true; S.potions.push(S.shop.potion.id); sfx.gold(); } render(); }
  else if (a === 'shop-remove') { S.screen = 'remove'; render(); }
  else if (a === 'remove-card') { S.gold -= S.shop.removePrice; S.deck.splice(Number(idx), 1); S.shop.removePrice += 25; sfx.hit(); S.screen = 'shop'; render(); }
  else if (a === 'event-choice') { S.event.result = S.event.choices[Number(idx)].apply(); sfx.buff(); render(); }
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { toggleMute(); render(); }
  else if (ev.key === 'Escape') { S.selected = null; render(); }
  else if (S.screen === 'combat' && /^[1-9]$/.test(ev.key)) tryPlayCard(Number(ev.key) - 1);
  else if (S.screen === 'combat' && (ev.key === 'e' || ev.key === 'E' || ev.key === 'Enter')) {
    S.selected = null; endTurn(S); afterCombatAction();
  } else if (S.screen === 'start' && ev.key === 'Enter') {
    S.reachable = S.map.rows[0].map((n) => n.id); S.screen = 'map'; render();
  }
});

/* ---------------- backdrop: moon, stars, layered waves ---------------- */
function backdrop() {
  const cv = document.getElementById('backdrop'), ctx = cv.getContext('2d');
  const stars = Array.from({ length: 130 }, (_, i) => ({
    x: (i * 37.7 % 100) / 100, y: (i * 53.3 % 55) / 100, r: (i % 3) * 0.6 + 0.6,
  }));
  function frame(t) {
    cv.width = innerWidth; cv.height = innerHeight;
    const g = ctx.createLinearGradient(0, 0, 0, cv.height);
    g.addColorStop(0, '#071a26'); g.addColorStop(0.55, '#0a2e3d'); g.addColorStop(1, '#051e29');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,240,200,.85)';
    for (const s of stars) { ctx.beginPath(); ctx.arc(s.x * cv.width, s.y * cv.height, s.r, 0, 7); ctx.fill(); }
    const mx = cv.width * 0.86, my = cv.height * 0.15;
    const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 130);
    glow.addColorStop(0, 'rgba(255,220,150,.5)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(mx - 140, my - 140, 280, 280);
    ctx.fillStyle = '#f7e3b0'; ctx.beginPath(); ctx.arc(mx, my, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a2e3d'; ctx.beginPath(); ctx.arc(mx + 15, my - 7, 29, 0, 7); ctx.fill();
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = `rgba(${10 + layer * 8},${52 + layer * 14},${70 + layer * 16},${0.35 + layer * 0.2})`;
      ctx.beginPath(); ctx.moveTo(0, cv.height);
      const base = cv.height * (0.78 + layer * 0.08);
      for (let x = 0; x <= cv.width; x += 14) {
        ctx.lineTo(x, base + Math.sin(x / 130 + t / (900 + layer * 350) + layer * 2) * 9);
      }
      ctx.lineTo(cv.width, cv.height); ctx.closePath(); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ---------------- screenshot scenes (real state, seeded) ---------------- */
function setupShot(kind) {
  S.relics = ['oilskin', 'ember', 'thornshell'];
  S.potions = ['heal', 'bomb'];
  S.deck.push({ id: 'harpoon', up: false }, { id: 'brine', up: true }, { id: 'mist', up: false },
    { id: 'beacon', up: false }, { id: 'sweep', up: false }, { id: 'stillwater', up: false });
  if (kind === 'map') {
    let node = S.map.rows[0][1];
    for (let r = 0; r < 4; r++) {
      node.done = true; S.currentNode = node.id; S.floor = node.row;
      node = node.next.map((id) => S.map.byId[id]).sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col))[0];
    }
    S.reachable = S.map.byId[S.currentNode].next;
    S.hp = 61; S.gold = 168; S.screen = 'map';
  } else if (kind === 'reward') {
    S.hp = 52; S.gold = 203; S.floor = 4;
    S.reward = { gold: 74, cards: ['glassstorm', 'corrode', 'keeper'], potion: POTION_BY_ID.bomb,
      relic: RELIC_BY_ID.lantern, elite: true };
    gainRelic('lantern');
    S.screen = 'reward';
  } else if (kind === 'boss' || kind === 'combat') {
    const boss = kind === 'boss';
    S.hp = boss ? 46 : 63; S.gold = boss ? 264 : 141; S.floor = boss ? 8 : 4;
    startCombat(S, boss ? ['tidefather'] : ['witch', 'shark', 'jelly'], boss ? 'boss' : 'battle', S.floor);
    const c = S.combat;
    c.hand = (boss
      ? ['glassstorm', 'stillwater', 'brine', 'harpoon', 'secondwind']
      : ['harpoon', 'brine', 'mist', 'sweep', 'beacon']).map((id) => ({ id, up: id === 'brine' }));
    c.discard = [{ id: 'spark', up: false }, { id: 'ward', up: false }, { id: 'flare', up: false }, { id: 'chart', up: false }];
    c.energy = 2; c.block = 9; c.str = 2; c.turn = boss ? 5 : 3;
    c.enemies[0].vuln = 2; c.enemies[0].brine = 5;
    c.enemies[0].hp = Math.round(c.enemies[0].maxHp * (boss ? 0.55 : 0.68));
    if (c.enemies[1]) { c.enemies[1].weak = 1; c.enemies[1].hp = Math.round(c.enemies[1].maxHp * 0.8); }
    S.log = boss
      ? ['The Hollow Tidefather fills the tower door.', 'Brine eats at its hollow ribs.', 'Turn 5. The lantern gutters, then holds.']
      : ['Tide Witch & Reef Shark & Pale Jelly block the flooded stair!', 'You play Flare Up.', 'Turn 3. The lantern gutters, then holds.'];
    float(S, 'e0', boss ? '-18' : '-14', 'dmg');
    float(S, 'e0', 'Brine 5', 'poison');
    float(S, 'player', '⬢ +9', 'blocked');
    S.screen = 'combat';
  } else {
    S.screen = 'start';
  }
}

S = newRun(seedFromUrl());
const shot = params.get('shot');
if (shot) setupShot(shot);
backdrop();
render();
// Harmless debug hook for automated play tests.
window.__tideglass = { state: () => S, version: 1 };
