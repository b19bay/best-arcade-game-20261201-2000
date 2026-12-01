# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/b19bay/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/b19bay/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

CRANEWAY: harbor-crane arcade — catch 3 crate types across 8 ships, gold-crate risk bonus, combo meter, 3 lives, instant restart.

Operate a harbor crane over a dawn-lit dock. Crates rain from the sky — steer the crane with arrow keys or the mouse, catch them in the bucket, and stack them on the barge. Wood pays 100, steel 150, gold 500 but falls fast; consecutive catches build a combo multiplier up to x3. A dropped crate costs a life and resets the combo. From ship 3, wind gusts push crates sideways. Serve all 8 ships to win the harbor's cheer.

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
- **Catch:** falling crates land in the yellow bucket. Gold crates glow and pay 5×.
- **Score:** top center. **Lives:** hearts top right (and hull marks on the barge). **Ship:** top left, with crates resolved out of the ship's quota.
- **Combo:** the meter under the score — every catch adds +0.1×, a miss resets it.
- **Restart:** R, instantly, from anywhere. P pauses. Enter starts from the title screen.

## Files

- `game/index.html` — the page; `game/src/config.js` (waves, speeds, scoring), `input.js` (keyboard + mouse), `world.js` (crane, crates, barge, waves), `render.js` (canvas drawing + HUD), `audio.js` (synthesized WebAudio bleeps), `main.js` (fixed-timestep loop), `shots.js` (deterministic screenshot states).
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`.
- `screenshots/` — three real renders of the game's own code: mid-wave action (cover), a gold-crate risk moment, and game over with the final score.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sshpf2pk&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
