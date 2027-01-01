# Greenape 3D analytics (PostHog)

The 3D game sends anonymous play counts to the same PostHog project as the 2D game and Koi Sanctuary (US cloud). The code is in `js/track.js`.

- Every event name starts with `g3_` and carries `game: "greenape3d"`.
- No names, no typed text, no page views, no automatic clicks and no screen recordings.
- Only `kamalraj21.github.io` sends events. Local copies and test versions send nothing. To count another site, add its address to `live` in `js/track.js`.

## Switches

| Add to the address | What it does |
|---|---|
| `?me=1` | Stops counting this browser from now on. `?me=0` undoes it. Use it on your own devices |
| `?ref=whatsapp` | Labels where the visitor came from. Any short word works |
| `?analytics=off` | Sends nothing for this visit |
| `?debug=analytics` | Prints each event in the browser console |

## On every event

`build`, `device`, `returning` (true from the second visit), `visit` (number) and `days_since_first`. A visit is new after 30 minutes away, so a refresh does not count as coming back.

## Events

| Event | When | Key details |
|---|---|---|
| `g3_open` | The page opens | `ref` |
| `g3_ready` | Loading has finished | `load_s`, `gfx` |
| `g3_fail` | The game could not start | `why`, `msg` |
| `g3_start` | A run starts | `mode` (night, roam, mission), `mission`, `play_in_visit` |
| `g3_end` | A run ends | `ended` (won, lost, banked, busted, quit to menu, restarted, closed the page), `seconds`, `walls`, `kos`, `hearts`, `rep` |
| `g3_wall` | A wall is painted (up to 25 a visit) | `walls`, `mode` |
| `g3_ping` | Each full minute of play (up to 20 a visit) | `minute` |
| `g3_perf` | Once per run, after about 20 seconds | `fps`, `gfx`, `res_scale` |
| `g3_upgrade` | A garage upgrade | `item`, `level` |
| `g3_story` | The Story button | |
| `g3_error` | A script error (up to 5 a visit) | `msg`, `file`, `line` |

## Limits

A "player" is one browser on one device. The same person on a phone and a laptop counts as two, private windows count as new people, and ad blockers can hide some players. Being knocked out in free roam does not end a run.

## Check the tracking

`source/tests/trackcheck.py` plays the page with a stand-in for PostHog, so no test data reaches the real project.
