# Greenape analytics (PostHog)

Greenape sends events to the same PostHog project as Koi Sanctuary (US cloud). To keep the two games apart:

- Every Greenape event name starts with `ga_`.
- Every event carries `game: "greenape"`.
- Greenape sends no `$pageview` / `$pageleave`, has autocapture and session recording off, and never sends the player's tag text.
- Nothing is sent from `localhost`, `127.0.0.1`, `file://`, or with `?analytics=off`.
- Add `?debug=analytics` to the URL to print every event in the browser console.

## Context on every event

`game`, `build`, `device` (mobile/desktop), `returning`, `day_bucket` (d0, d1, d2-3, d4-7, d8+), `session_bucket` (1, 2, 3-5, 6+).

## Events

| Event | When | Key properties |
|---|---|---|
| `ga_run_start` | Every run starts | `cartoon` (true/false), `mode` (normal/daily), `opener` (ratpack/ambush/traffic/tagrun/hot), `start_district`, `rider` (rider/kid/pro style, never the name), `riders_on_device`, `run_in_session`, `ref`, `upgrade_levels`, `custom_tag`, `input` (touch/kb/pad), `orientation` |
| `ga_mission` | Story mission starts, completes or fails | `id` (m1–m7), `result` (start/complete/fail), `t` |
| `ga_egg` | An Easter egg is found for the first time | `egg`, `found` |
| `ga_gold_banana` | A golden banana is collected | `n` (total for the rider) |
| `ga_profile` | A rider is created, switched or removed | `action`, `kind` (rider/kid/pro). Names are never sent. |
| `ga_unlock` | A district unlocks | `district` |
| `ga_district_pick` | Player picks a start district | `district` |
| `ga_run_end` | Death, quit to menu, or restart | `ended`, `score`, `duration_s`, `distance_m`, `level`, `district`, `last_hit`, `kos`, `tags`, `cops`, `bosses`, `escapes`, `rages`, `flips`, `best_trick`, `max_wanted`, `goal_done`, `rep_earned` (death only) |
| `ga_hit` | Player loses a heart (max 25 per session) | `src` (chain, gun, taxi, ram, block, spike, stall, hook, molly, snipe, strafe, bail), `level`, `district`, `hp_left`, `wanted`, `t` |
| `ga_boss_start` / `ga_boss_down` | Boss appears / is beaten | `boss` (tusk/chopper), `nth`, `fight_s`, `hp_player` |
| `ga_district` | New district reached | `to` |
| `ga_ob` | First-session firsts (punch, ko, tag, rage, cop_down) | `step`, `t` |
| `ga_open` | Garage or tag designer opened | `screen` |
| `ga_garage_buy` | Upgrade bought | `item`, `level`, `cost` |
| `ga_tag_saved` | Tag saved | `font`, `fill`, `custom_text` (true/false only) |
| `ga_toon` | Cartoon mode switched on or off | `on` |
| `ga_ping` | Each 60 s of visible play (max 15 per session) | `minute`, `level`, `district` |
| `ga_perf` | Once per run, after ~1,200 frames | `fps`, `res_scale`, `hi_quality` |
| `ga_error` | Game recovered from an error (max 5 per session) | `msg`, `where` |

## Suggested dashboard: "Greenape Pilot"

Filter every insight by `game = greenape`.

1. **Run length**: Trends, `ga_run_end`, median of `duration_s`, breakdown by `device`.
2. **What kills players**: Trends, `ga_hit`, breakdown by `src`; second breakdown by `district`.
3. **Boss wall**: Funnel `ga_boss_start` → `ga_boss_down`, breakdown by `boss`.
4. **Onboarding**: Funnel `ga_run_start` (first run) → `ga_ob step=punch` → `ga_ob step=ko` → `ga_ob step=tag`.
5. **Feature discovery**: Trends, `ga_open` by `screen`, and `ga_garage_buy` by `item`.
6. **Retention**: Retention, `ga_run_start` first time → `ga_run_start`, daily, 7 periods.
7. **Performance**: Trends, `ga_perf`, median `fps`, breakdown by `device`; plus `ga_error` count by `msg`.
8. **Daily challenge**: Trends, `ga_run_end` where `mode = daily`, breakdown by `goal_done`.

## Keeping Koi Sanctuary clean

Koi's insights use Koi's own event names, so they are unaffected. Any Koi insight that counts **all events** or **all users** (for example a "unique users this week" chart with no event filter) should add `game is not set` to exclude Greenape.
