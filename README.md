# Greenape

Tag the city. Outrun the cops. Wreck the gangs. Pull stunts nobody believes.

Greenape is a side-scrolling street action game: a graffiti-artist ape on a chopper fights gangs, escapes the police and tags walls across the city. It runs in the browser on phones, tablets and laptops.

## Play

Open `index.html` through any static web server, for example:

```
python3 -m http.server
```

then visit http://localhost:8000. (Opening the file directly may block the images.)

## Controls

| Action | Touch | Keyboard | Controller |
|---|---|---|---|
| Throttle / brake | Left stick ← → | ← → | Left stick |
| Wheelie | Stick ↑ | ↑ | Stick ↑ |
| Duck / slam | Stick ↓ | ↓ | Stick ↓ |
| Jump / backflip | A | Space | A |
| Punch / weapon / air trick | B | J | B |
| Spray (hold) | X | K | X |
| Ape Rage | Y | L | Y |
| Pause | ⏸ | P | Start |

## Features

- Telegraphed attacks: a ring and button prompt show what is coming; act late for a PERFECT.
- Gangs: Chain Rat, Shotgun Boar, and the boss Big Tusk.
- Police by wanted level: cruisers, roadblocks, SWAT spike strips, a patrol helicopter, and the boss Air Unit 9. Hide in tunnels or use a respray shop to lose your stars.
- Districts: Old Town, Neon Market, Rooftops, Subway and The Docks, each with its own hazard, enemy mix, music key and boss.
- Rooftops: jump roof gaps and AC units, the Roof Raccoon rides behind you and fires his harpoon gun (high = duck, low = jump), then pulls alongside to be punched, and the Big Dozer boss rams from behind, throws barrels and AC chunks, then overheats.
- Subway: lights go out every few seconds (trust the warning rings), trains roar past behind you, flare riders throw flares you have to jump, and the Rail King boss rams with a plough and swings a pipe.
- Frenzy: land 3 hits or PERFECT dodges in a row without getting hit and Greenape goes feral for 5 seconds (faster, harder hits, higher jumps, roars and taunts).
- Smart combat: button mashing doesn't pay. Rats block spam, punching during a wind-up counters for double damage, chains come high (duck) or low (jump), and boars can feint.
- Story mode: Banana Republic, chapter 1 (Curfew City). Seven missions across the five districts, told over pirate radio, each with its own goals such as spraying stencils, losing the cops or beating a boss. Progress and REP rewards are saved per rider.
- Stencils: besides your own tag, walls can ask for a peace sign, ape face, no-peel banana or raised fist stencil.
- Secrets: there are hidden Easter eggs. No spoilers here.
- Riders: each player on a device gets their own save (garage, REP, tag, best score, unlocked districts). Pick a style on first launch: Rider (with tips), Kid (Cartoon mode) or Pro (no tips). Up to six riders per device. Saves stay in the browser on that device; nothing is uploaded.
- District select: beat a district's boss to unlock the next one, then start any run there. Daily runs always start in Old Town.
- Every run opens differently (rat pack, ambush, traffic, tag run or hot start), and the game avoids repeating the same threat three times in a row.
- Stunts, weapons (bat, paint bombs), Ape Rage, power-ups.
- Tag designer: your own tag appears on every wall you spray.
- Garage: spend REP earned each run on upgrades.
- Daily challenge and a highlight clip at the end of each run.

## Cartoon mode

A kid-friendly option with the same gameplay: guns become toy paint blasters, molotovs become paint balloons, and fire becomes paint confetti. Turn it on from the title screen or the pause menu, or share the link with `?cartoon=1`:

https://kamalraj21.github.io/greenape/?cartoon=1

## Analytics

Anonymous gameplay analytics via PostHog: see [ANALYTICS.md](ANALYTICS.md). No personal data; nothing is sent from localhost; add `?analytics=off` to disable.

## Project layout

- `index.html`: the whole game (HTML, CSS and JavaScript in one file). Search for `// =====` headings to find sections: config, districts, bosses, police escape, weapons, meta, update, draw.
- `*.webp`: character, vehicle and background art.
- `tools/cut_sprites.py`: cuts characters out of a white background (removes enclosed white gaps and edge fringes).

Art was generated with Figma AI and cut out with the tool above.
