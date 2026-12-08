# Crimson Derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zhaozi136-stack/crimson-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zhaozi136-stack/crimson-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Crimson Derby is a five-a-side arcade soccer game that plays offline in a desktop browser from its own files. Crimson Foxes take on Azure Sharks in a two-minute derby: pass to shape a move, press to win the ball back, sprint on a stamina budget, and shoot when the goal opens up. A crowd watches from the stands and erupts — confetti and all — when the ball crosses the line.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network request: every file the game loads lives under `game/`.

## How to play

- **WASD / arrows** — move the highlighted Fox (gold ring, gold arrow)
- **Shift** — sprint; it drains stamina, shown under your player
- **Space** — pass toward the pointer (or tackle when defending)
- **K** — shoot at goal; click near the goal to shoot, click elsewhere to pass
- **Tab / Q** — switch to the Fox nearest the ball
- **Enter** — kick off / play again · **P** — pause · **R** — restart · **M** — mute

The match lasts 2:00. Goals pause play for a celebration, then the conceding team kicks off. At full time the result screen shows the score and the winner.

## What is inside

- `game/src/config.js` — pitch, teams, tuning and palette
- `game/src/audio.js` — whistle, kick, pass and crowd cheer, all synthesized
- `game/src/input.js` — keyboard and mouse
- `game/src/ball.js` — ball physics, rising shots and goal detection
- `game/src/players.js` — control, stamina, tackling and the AI (pressing, marking, runs, dribbling, passing, shooting)
- `game/src/match.js` — clock, kickoffs, goals and the final whistle
- `game/src/render.js` — stadium, crowd, marked pitch, players, ball, scoreboard and overlays
- `game/src/main.js` — the game loop and the `?shot=` screenshot scenes

All sounds are synthesized with WebAudio; there are no audio files and no external requests.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zi-zhao&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
