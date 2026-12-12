// Turn-based combat engine. Mutates run state S (see main.js for its shape)
// and appends floating-number / log events the renderer displays.
import { resolve } from './cards.js';
import { ENEMY_BY_ID } from './enemies.js';
import { sfx } from './audio.js';

let floaterId = 0;
export function float(S, target, text, cls = 'dmg') {
  S.floaters.push({ id: ++floaterId, target, text, cls });
}
const log = (S, msg) => { S.log.push(msg); if (S.log.length > 6) S.log.shift(); };
const has = (S, relic) => S.relics.includes(relic);

export function makeEnemy(S, defId) {
  const def = ENEMY_BY_ID[defId];
  const hp = S.rng.int(def.hp[0], def.hp[1]);
  return {
    defId, name: def.name, art: def.art, hue: def.hue, tier: def.tier,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, brine: 0,
    moveIdx: def.tier === 'normal' ? S.rng.int(0, def.moves.length - 1) : 0,
    hitFlash: 0,
  };
}
export const currentMove = (e) => ENEMY_BY_ID[e.defId].moves[e.moveIdx % ENEMY_BY_ID[e.defId].moves.length];

export function intentLabel(e) {
  const m = currentMove(e);
  switch (m.kind) {
    case 'atk': return { icon: '⚔', text: `${calcEnemyDmg(e, m.dmg)}${m.hits > 1 ? `×${m.hits}` : ''}`, cls: 'atk', title: `Will attack for ${calcEnemyDmg(e, m.dmg)}${m.hits > 1 ? `, ${m.hits} times` : ''}` };
    case 'block': return { icon: '⬢', text: `${m.amt}`, cls: 'def', title: `Will gain ${m.amt} Block` };
    case 'buff': return { icon: '▲', text: `+${m.str} STR`, cls: 'buff', title: `Will gain ${m.str} Strength` };
    case 'debuff': return { icon: '▼', text: [m.weak && `${m.weak} Weak`, m.vuln && `${m.vuln} Vuln`].filter(Boolean).join(' '), cls: 'debuff', title: 'Will weaken you' };
    case 'brine': return { icon: '⚗', text: `${m.amt} Brine`, cls: 'debuff', title: `Will apply ${m.amt} Brine (poison)` };
    default: return { icon: '?', text: '', cls: '', title: '' };
  }
}
function calcEnemyDmg(e, base) {
  let d = base + e.str;
  if (e.weak > 0) d = Math.floor(d * 0.75);
  return Math.max(0, d);
}

export function startCombat(S, enemyIds, type, row) {
  S.combat = {
    type, row, turn: 1, energy: 3, block: has(S, 'oilskin') ? 6 : 0,
    str: has(S, 'compass') ? 1 : 0, weak: 0, vuln: 0, brine: 0,
    enemies: enemyIds.map((id) => makeEnemy(S, id)),
    draw: S.rng.shuffle(S.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [], retainBlock: false,
    firstAttackUsed: false, over: null,
  };
  if (has(S, 'ember')) S.combat.energy += 1;
  if (has(S, 'lantern')) S.combat.enemies.forEach((e) => (e.vuln += 2));
  S.log = [`${S.combat.enemies.map((e) => e.name).join(' & ')} ${S.combat.enemies.length > 1 ? 'block' : 'blocks'} the flooded stair!`];
  drawCards(S, has(S, 'tidepearl') ? 6 : 5);
}

export function drawCards(S, n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) {
      if (!c.discard.length) return;
      c.draw = S.rng.shuffle(c.discard); c.discard = [];
      log(S, 'Discard shuffled back into the draw pile.');
    }
    if (c.hand.length < 10) c.hand.push(c.draw.pop());
  }
}

function damageEnemy(S, idx, raw, source = 'card') {
  const e = S.combat.enemies[idx];
  if (!e || e.hp <= 0) return;
  let d = raw;
  if (source === 'card' && S.combat.weak > 0) d = Math.floor(d * 0.75);
  if (e.vuln > 0) d = Math.floor(d * 1.5);
  const blocked = Math.min(e.block, d);
  e.block -= blocked; d -= blocked;
  e.hp -= d; e.hitFlash = Date.now();
  float(S, `e${idx}`, blocked && !d ? `⬢ ${blocked}` : `-${d}`, d ? 'dmg' : 'blocked');
  if (d > 0) sfx.hit();
  if (e.hp <= 0) { e.hp = 0; S.stats.kills++; log(S, `${e.name} sinks beneath the tide.`); sfx.death(); }
}
function damagePlayer(S, raw, attackerIdx) {
  const c = S.combat;
  let d = raw;
  if (c.vuln > 0) d = Math.floor(d * 1.5);
  const blocked = Math.min(c.block, d);
  c.block -= blocked; d -= blocked;
  S.hp -= d;
  float(S, 'player', d ? `-${d}` : `⬢ ${blocked}`, d ? 'hurt' : 'blocked');
  if (d > 0) { sfx.hurt(); if (has(S, 'thornshell') && attackerIdx != null) damageEnemy(S, attackerIdx, 3, 'thorns'); }
  else sfx.block();
  if (S.hp <= 0) { S.hp = 0; c.over = 'lose'; }
}
const alive = (S) => S.combat.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
function checkWin(S) {
  if (S.combat && S.combat.enemies.every((e) => e.hp <= 0)) S.combat.over = 'win';
}

export function playCard(S, handIdx, targetIdx) {
  const c = S.combat;
  if (!c || c.over) return false;
  const entry = c.hand[handIdx];
  if (!entry) return false;
  const card = resolve(entry), f = card.fx;
  if (card.cost > c.energy) { log(S, 'Not enough Energy.'); return false; }
  const targets = f.aoe ? alive(S).map(([, i]) => i)
    : targetIdx != null ? [targetIdx] : alive(S).slice(0, 1).map(([, i]) => i);
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  S.stats.cardsPlayed++;
  sfx.card();
  log(S, `You play ${card.name}.`);
  if (f.dmg || f.blockAsDmg) {
    let base = f.blockAsDmg ? c.block : f.dmg + c.str;
    if (f.exhaustBonus) base += f.exhaustBonus * c.exhaustPile.length;
    if (!c.firstAttackUsed && has(S, 'mirror') && card.type === 'Attack') base += 6;
    for (const t of targets) {
      let d = base;
      if (f.brineBonus && c.enemies[t].brine > 0) d += f.brineBonus;
      for (let h = 0; h < (f.hits || 1); h++) damageEnemy(S, t, d);
    }
    if (card.type === 'Attack') c.firstAttackUsed = true;
  }
  for (const t of targets) {
    const e = c.enemies[t];
    if (e.hp <= 0) continue;
    if (f.vuln) { e.vuln += f.vuln; float(S, `e${t}`, `Vuln ${e.vuln}`, 'status'); }
    if (f.weak) { e.weak += f.weak; float(S, `e${t}`, `Weak ${e.weak}`, 'status'); }
    if (f.brine) { e.brine += f.brine; float(S, `e${t}`, `Brine ${e.brine}`, 'poison'); sfx.poison(); }
    if (f.doubleBrine) { e.brine *= 2; float(S, `e${t}`, `Brine ${e.brine}!`, 'poison'); sfx.poison(); }
  }
  if (f.block) { c.block += f.block; float(S, 'player', `⬢ +${f.block}`, 'blocked'); sfx.block(); }
  if (f.retainBlock) c.retainBlock = true;
  if (f.str) { c.str += f.str; float(S, 'player', `STR +${f.str}`, 'buff'); sfx.buff(); }
  if (f.energy) { c.energy += f.energy; float(S, 'player', `⚡ +${f.energy}`, 'buff'); }
  if (f.heal) { S.hp = Math.min(S.maxHp, S.hp + f.heal); float(S, 'player', `+${f.heal} HP`, 'heal'); }
  if (f.gold) { S.gold += f.gold; S.stats.goldEarned += f.gold; float(S, 'player', `+${f.gold} gold`, 'gold'); sfx.gold(); }
  if (f.draw) drawCards(S, f.draw);
  if (f.exhaust) c.exhaustPile.push(entry); else c.discard.push(entry);
  checkWin(S);
  return true;
}

export function usePotion(S, idx) {
  const c = S.combat, id = S.potions[idx];
  if (!id || !c || c.over) return false;
  S.potions.splice(idx, 1);
  if (id === 'heal') { S.hp = Math.min(S.maxHp, S.hp + 12); float(S, 'player', '+12 HP', 'heal'); }
  if (id === 'energy') { c.energy += 2; float(S, 'player', '⚡ +2', 'buff'); }
  if (id === 'block') { c.block += 14; float(S, 'player', '⬢ +14', 'blocked'); }
  if (id === 'strength') { c.str += 2; float(S, 'player', 'STR +2', 'buff'); }
  if (id === 'bomb') alive(S).forEach(([, i]) => damageEnemy(S, i, 16, 'potion'));
  sfx.buff(); checkWin(S);
  return true;
}

export function endTurn(S) {
  const c = S.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  sfx.turn();
  // Enemies act: Brine ticks first, then their telegraphed move.
  c.enemies.forEach((e, i) => {
    if (e.hp <= 0 || c.over) return;
    if (e.brine > 0) {
      e.hp -= e.brine; e.hitFlash = Date.now();
      float(S, `e${i}`, `-${e.brine} brine`, 'poison'); sfx.poison();
      e.brine = Math.max(0, e.brine - 1);
      if (e.hp <= 0) { e.hp = 0; S.stats.kills++; log(S, `${e.name} dissolves in brine.`); return; }
    }
    e.block = 0;
    const m = currentMove(e);
    e.moveIdx++;
    if (m.kind === 'atk') for (let h = 0; h < (m.hits || 1) && !c.over; h++) damagePlayer(S, calcEnemyDmg(e, m.dmg), i);
    else if (m.kind === 'block') { e.block += m.amt; float(S, `e${i}`, `⬢ +${m.amt}`, 'blocked'); }
    else if (m.kind === 'buff') { e.str += m.str; float(S, `e${i}`, `STR +${m.str}`, 'buff'); log(S, `${e.name} gathers strength.`); }
    else if (m.kind === 'debuff') {
      if (m.weak) c.weak += m.weak;
      if (m.vuln) c.vuln += m.vuln;
      float(S, 'player', [m.weak && `Weak ${c.weak}`, m.vuln && `Vuln ${c.vuln}`].filter(Boolean).join(' '), 'status');
    } else if (m.kind === 'brine') { c.brine += m.amt; float(S, 'player', `Brine ${c.brine}`, 'poison'); }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
  });
  checkWin(S);
  if (c.over) return;
  // New player turn.
  c.turn++; S.stats.turns++;
  if (c.brine > 0) {
    S.hp -= c.brine; float(S, 'player', `-${c.brine} brine`, 'poison');
    c.brine = Math.max(0, c.brine - 1);
    if (S.hp <= 0) { S.hp = 0; c.over = 'lose'; return; }
  }
  if (!c.retainBlock) c.block = 0;
  c.retainBlock = false;
  c.energy = 3 + (has(S, 'hourglass') && c.turn % 3 === 0 ? 1 : 0);
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  drawCards(S, 5);
  log(S, `Turn ${c.turn}. The lantern gutters, then holds.`);
}
