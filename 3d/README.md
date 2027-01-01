# Greenape 3D: Night Run

The 3D version of Greenape: ride, fight the gangs, dodge the police, tag walls and bank your REP at the hideout. It is separate from the side-scroller in the root of this repo and changes nothing there.

**Status: playtest build, 1 January 2027.** Missions, free roam, Night Run and the garage are all playable. Next: feedback from the first players.

## Play

Live at https://kamalraj21.github.io/greenape/3d/

To run it on your own computer:

Serve the repo with any static web server and open `/3d/`:

```
python3 -m http.server
```

Then visit http://localhost:8000/3d/. Opening the file directly will not work, because the browser blocks the models. Add `?gfx=high` or `?gfx=low` to force a graphics setting.

## What is in the folder

| Path | What it holds |
|---|---|
| `index.html`, `js/` | The game |
| `*_hi.glb`, `*_lo.glb`, `tex/` | Models and textures: `hi` for computers, `lo` for phones |
| `art/`, `snd/`, `font/`, `lib/` | Graffiti, sound, fonts and three.js |
| `source/` | Scripts that prepare models, test scripts and the model prompts |
| `CREDITS.txt` | Credits and licences. Keep these with the game |

## Code map

| File | Job |
|---|---|
| `js/game.js` | Loading, riding, police, scoring, cameras and the main loop |
| `js/hero.js` | Every rider: skeleton, poses, bikes, weapons and cars |
| `js/fight.js` | Gangs, strikes, crates, carts and roadblocks |
| `js/beat.js` | The rhythm: what turns up next, and the quick tags |
| `js/swag.js` | Attitude: style rank, taunts, wheelies, comic hit words, one-liners and the beat |
| `js/body.js` | Motion: springs for bodies, bikes and cars, and the keyframes for each punch, swing and throw |
| `js/jobs.js` | Bounties with bosses, ambushes and the cash van |
| `js/brain.js` | How gangs and police think, and Greenape's fighting styles |
| `js/phys.js` | Solid vehicles: scrapes, slams, takedowns and roof bounces |
| `js/missions.js` | The ten missions (plain data at the top) and free roam |
| `js/turf.js` | Drained gang blocks, and the colour that floods back when a wall is painted |
| `js/track.js` | Anonymous play counts. See `ANALYTICS.md` |
| `js/world.js` | The city, signs, ramps and gang props |
| `js/cult.js` | Gang names, colours, symbols and lines |
| `js/core.js` | Track, lighting and shared materials |
| `js/director.js`, `js/fx.js`, `js/audio.js`, `js/garage.js` | Action cameras, effects, sound and upgrades |

## Loading screen and story

The loading screen is a four-panel comic page in `index.html`, with art in `art/s1.webp` to `s4.webp`. To remake the panels, run `source/tests/stills.py`, then `source/assets/comic.py`. `source/assets/apegreen.py` sets the colour of Greenape's fur.

## Swap in a new character model

Characters use one skinned mesh with 18 named bones. The full spec is in every character prompt in `source/prompts/index.html`.

1. Save the new file under its short name: `rat`, `boar`, `hyena`, `gnash`, `wick`, `mama` or `kick`.
2. Run `prep_char.py <name>` in `source/assets`, then `node char.mjs <name>` in `source/build`. The scripts use the original workspace paths, so change those first.
3. If the candles moved, run `wicks.py` and update the positions in `CAST` in `js/hero.js`.
4. Run the scripts in `source/tests` and look at the pictures before replacing the old model.

## To do

- More detailed Mama Grin, Chain Rat and Saint Gnash. The current models lost detail from their approved pictures.
- Playtest: is another ride tempting, are the fights clear, do bosses feel special, is the difficulty right?
- Decide whether to release it on itch.io as well.
