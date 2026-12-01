# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/b19bay/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/b19bay/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

CRANEWAY: harbor-crane arcade — catch 4 crate types across 8 ships, 2 boss freighters, gust ×2 bonus, ship medals, 4 crane upgrades, 3 lives, instant restart.

Operate a harbor crane over a dawn-lit dock. Crates rain from the sky — steer the crane with arrow keys or the mouse, catch them in the bucket, and stack them on the barge. Wood pays 100, steel 150, gold 500 but falls fast, storm crates pay 300 at 1.6× speed with double wind drift; consecutive catches build a combo multiplier up to x3. A dropped crate costs a life and resets the combo. From ship 3, wind gusts push crates sideways — and every catch made during a gust pays double. Ships 4 and 8 are boss freighters with bigger quotas, faster spawns, and giant anchor crates worth 1500 — ship 8, the storm freighter, carries two anchors and spawns storm crates twice as often. Every ship served earns a medal by catch rate (gold 90%, silver 75%, bronze 60%). Between ships, spend score on 4 crane upgrades — wider bucket, swifter crane, magnet, spare hull — that last the whole run. Serve all 8 ships to win the harbor's cheer.

## Run it

```sh
# Play in a browser (serves game/ on localhost:8080)
node serve.ts
# or: python3 -m http.server 8080 --directory game

# Build the hand-in output (game/ + screenshots/ + dossier.json)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it plays

- **Move:** ← → or A/D, or move the mouse. The crane answers in the same frame.
- **Catch:** falling crates land in the yellow bucket. Gold crates glow and pay 5×; storm crates crackle violet and pay 300; the boss ships' anchor crate is twice as wide and pays 1500.
- **Score:** top center. **Lives:** hearts top right (and hull marks on the barge). **Ship:** top left, with crates resolved out of the ship's quota and the medal row beneath it.
- **Combo:** the meter under the score — every catch adds +0.1×, a miss resets it. **Gusts:** from ship 3, a gust blows every ~6 s for 2.5 s — the wind doubles and every catch during a gust pays ×2. A gust catch at full combo pays 6×.
- **Boss ships:** ships 4 and 8 are heavy freighters — 6 extra crates, faster spawns, anchor crates mid-ship worth 1500 each. Ship 8, the storm freighter, carries two anchors and doubles the storm-crate rate.
- **Crane upgrades:** between ships, spend score on 4 tracks — WIDE BUCKET (+14 px per level, 400/900/1600), SWIFT CRANE (+15% speed per level, 400/900/1600), MAGNET (pulls near crates to the bucket, 70/120/170 px, 600/1200/2000), SPARE HULL (restores 1 lost life, once per run, 2500). Press 1–4 to buy, ENTER to sail on. Upgrades persist for the whole run and show in the HUD.
- **Medals:** each ship served earns gold, silver, or bronze by catch rate; the row fills as you serve ships, and the game-over screen shows the full set.
- **Restart:** R, instantly, from anywhere. P pauses. Enter starts from the title screen.

## Files

- `game/index.html` — the page; `game/src/config.js` (waves, speeds, scoring, depth numbers), `depth.js` (boss ships, anchor crates, gust cycle, medals, catch points), `upgrades.js` (crane upgrade tracks, costs, effects, boss anchor counts), `input.js` (keyboard + mouse), `world.js` (crane, crates, barge, waves, upgrade flow), `render.js` (canvas drawing + HUD + upgrade offer), `audio.js` (synthesized WebAudio bleeps), `main.js` (fixed-timestep loop), `shots.js` (deterministic screenshot states).
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`.
- `screenshots/` — three real renders of the game's own code: boss-ship action (cover), a gust ×2 risk moment, and game over with the final score and medals.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sshpf2pk&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
