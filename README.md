# emberfall-isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/wanglichao0315-muse/emberfall-isle/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/wanglichao0315-muse/emberfall-isle/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Isle.** An original survival game: a castaway washes up on a seeded island with a straw hat and a club. By day, gather wood, stone and berries from trees, rocks and bushes; before dusk, spend them on a campfire and a lean-to. By night the cold drains your warmth outside the firelight, and the gloom wolves come out — they stalk, they circle, and they will not cross the light. Eat, build, fight, and last three nights for the rescue sail.

Play it: serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — keyboard and mouse, no network, no build step.

The source is split by job: `js/world.js` the seeded island and its light, `js/survivor.js` the castaway and their three needs, `js/creatures.js` the wolves, `js/build.js` the campfire and lean-to, `js/hud.js` the ledger, `js/audio.js` synthesized sound, `js/main.js` the conductor. `main.ts` at the root hands the game in: it copies `game/` and `screenshots/` to the output and writes the dossier with the kit's vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7r95c7nt&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
