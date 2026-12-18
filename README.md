# makefun-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/naki0227/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/naki0227/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** — a complete card duel against Vesskar, the Ashen Regent. Four suits
(Ember, Tide, Thorn, Gilt), a 24-card deck, energy that grows each round, shield and poison,
and Resonance: the second card of one suit you play in a turn ignites its bonus. The Regent's
Intent line always tells the truth, so every hand is a decision about what to play, what to
pair, and what to save. Three difficulties, score, synthesized sound, keyboard and mouse,
fully offline static files — no build step, no network, no external assets.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in / verify the entry bundle locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Layout: `game/` is the playable game (`index.html`, `style.css`, `src/cards.js`,
`src/engine.js`, `src/render.js`, `src/audio.js`, `src/main.js`), `screenshots/` holds the
entry screenshots, and `main.ts` copies both to `/output` and writes `dossier.json` with the
kit's vendored `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
