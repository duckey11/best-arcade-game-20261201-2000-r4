# Emberwing Tide

[![Bounty](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Leaderboard](https://img.shields.io/badge/make.fun-leaderboard-0ea5e9)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)
[![Claim](https://img.shields.io/badge/make.fun-claim-22c55e)](https://make.fun/bounty/best-arcade-game-20261201-2000/claim)

**Owner:** [duckey11](https://github.com/duckey11) · **Repo:** best-arcade-game-20261201-2000-r4 · **Referral:** `4thwrkqf`

## The game

**EMBERWING TIDE: 12 currents, 14 ember-fiends, 7 relics, 3 storm wardens, wind-lane graze chains.**

You are Emberwing, a lantern moth guarding a night river valley. The tide-wind blows across the screen in visible glowing lanes, and riding a lit lane pays +10 score every second, so the score flows from the very first second, never waiting on an enemy.

Fly with arrows or WASD (the moth glides with real inertia), aim with the mouse, dash with Space or click and leave a trail of light. Graze ember-fiends at close range, gather light motes, and chain them into a combo up to x8. Fourteen fiend types each behave differently: weavers sine across the screen, divers telegraph then dive, snipers aim a visible line, shielded fiends are immune from the front, splitters burst into wisps, miners drop ember mines, lantern-thieves steal your motes, and cinders explode into bolts when they die.

Twelve currents escalate the wind, the speed and the fiend mix, then the tide turns endless. Storm wardens wait at currents 4, 8 and 12: HOWLING GALE (GUST / SWEEP / CALM), STATIC CROWN (CHARGE / SPARK / VENT) and THE BLACK TIDE (SURGE / CRASH / EBB), each with a health bar and named, readable attack states. Seven relics drop from fallen fiends: Lantern Flare, Gale Wings, Ember Shield, Slow Tide, Mote Magnet, Twin Sparks and Golden Moth. Three lives, an extra life every 30,000 points, and 20 feats to chase.

Everything is drawn in code on a 2D canvas with synthesized WebAudio sound, no external assets, no network requests.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Arrows / WASD to fly, mouse to aim, Space or click to dash, M to mute, R to restart.
