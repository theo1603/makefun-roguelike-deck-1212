# makefun-roguelike-deck-1212

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/theo1603/makefun-roguelike-deck-1212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/theo1603/makefun-roguelike-deck-1212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Tideglass Lantern

A complete, original roguelike deckbuilder in the browser. You are the last
lantern-keeper of a drowned coast: climb a branching map of flooded rooms —
battles, elites, rests, a tide-market, strange events and treasure — building
your deck card by card, until you face the Hollow Tidefather at the top.
Win, and the light comes back. Die, and the run ends; the next keeper starts
with a fresh deck.

## How to play

- Serve it: `node serve.ts`, then open http://localhost:8080 (or open
  `game/index.html` directly — no network, no build step).
- **Map:** click a glowing reachable room to enter it.
- **Combat:** each turn you have 3 energy and draw 5 cards. Click a card
  (or press its number key 1–9), then click an enemy if it needs a target.
  Enemy intents above their heads tell you exactly what they will do.
  Block absorbs damage; Vulnerable, Weak, Brine (poison) and Strength
  stack and interact. Press **E** or the End Turn button when done.
- **Rewards:** after victory pick 1 of 3 cards (or skip), collect gold,
  sometimes a potion or relic. Rests heal or upgrade a card; the market
  sells cards, relics and potions, and will burn a card out of your deck.
- **Keys:** 1–9 play cards, E end turn, M mute, Esc cancel targeting.
  Potions in the top bar are clickable.
- **Seeded runs:** `?seed=42` makes the map, decks and rewards reproducible.
  Screenshot scenes: `?shot=combat|map|reward|boss&seed=1`.

30 cards, 10 enemy kinds plus elites and a boss, 10 relics, 5 potions,
status-effect combos (Brine stacking, exhaust payoffs, retained block,
strength scaling), WebAudio sound effects, and floating damage numbers —
all vanilla HTML/CSS/JS, split into one-job modules under `game/src/`.

MIT licensed. `node main.ts` (with `MAKEFUN_OUTPUT_DIR` set locally) copies
`game/` + `screenshots/` out and writes the make.fun `dossier.json`.
