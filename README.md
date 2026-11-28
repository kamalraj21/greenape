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
- Districts: Old Town, Neon Market and The Docks, each with its own hazard, enemy mix and music key.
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
