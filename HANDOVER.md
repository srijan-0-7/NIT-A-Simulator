# Handover: NITA After Hours

Status as of 16 December 2026, commit after `291a392` on `main` (https://github.com/srijan-0-7/NIT-A-Simulator).
This is the document to read first if you are picking the project up. The plan to finish it is in
[docs/ROADMAP.md](docs/ROADMAP.md).

## In one paragraph

A browser game set on a block-for-block copy of the NIT Agartala campus, converted from the open Minecraft world at
https://github.com/pragyaangaur/NIT-Agartala-Minecraft (MIT). One generated `site/index.html` (about 760 KB of inline JS/CSS),
three.js, and the world as 64 lazily loaded tiles (about 10 MB). A single Python process (`server.py`, no dependencies beyond the
vendored `websockets`) serves the page and four WebSocket endpoints. It runs on any machine with Python 3.11+, and the solo parts
run on any static host.

## What a player can do today

| Area | What it is | Multiplayer? | Saved where |
|---|---|---|---|
| Explore | Walk/fly the whole campus, places list, map, sunset tour, share links, photo mode, day/sunset/night | Avatars, emotes, visit requests in rooms | Nothing saved |
| Nine sports | Badminton, table tennis, basketball, penalties, swimming, bench press, treadmill, cricket, volleyball at their real venues; Easy/Normal/Hard | Live 1v1 and 2v2 (badminton, volleyball, TT), simultaneous score attempts for the rest, 4-player knockout cup | Personal bests in localStorage |
| Lockdown | Social deduction in four real buildings (CSE, Library, Admin, Civil); tasks, ducts, sabotage, meetings, votes | 4–10 players with bot fill; host-run in the first player's browser | Nothing |
| Survival / Creative | Mining, crafting, smelting, farming, enchanting, brewing, redstone, mobs, day/night on the real campus | **Single-player only** | IndexedDB in the browser |
| Tree of NITA | Hang wish/gift/confession/etc. notes on the Knowledge Park tree; reactions, reports, yearly archive | Shared by everyone on the server | SQLite (`tree.sqlite3`) |
| Campus chat | One server-wide channel in any mode; Room / Nearby / Party channels in the same box once in a room | Everyone on the server | Server memory (last 40 lines) |
| Snow Park | Snowballs (T) at players, students and snowmen; Christmas layer (X) | Yes in rooms | Nothing |

Profiles (name, department, hall, jersey, hair) are local and unverified. Rejoining makes a fresh guest. Department and hostel
weekly totals live in server memory and reset on restart.

## How it is built

```
src/base/base.html        Core viewer (mesher, player, sky, UI). Edit here, never site/index.html.
src/modules/sp_*.js       Sports + venues + Christmas + polish, concatenated: core, racket, hoops_pens, more, venues, xmas, polish
src/club.*, lobby.html    Online client (rooms, people, matches, party, cup)
src/home.*                Title screen
src/tree.*                Tree of NITA client
src/lockdown/             Lockdown client, bots, maps, tasks
src/snow.js               Snow Park
src/campus.js/.css        Campus chat
src/survival/             Survival/Creative layer (sv_*.js), status in docs/SURVIVAL.md
build/build.py            base.html + modules + hook patches, then build/club.py, then build/survival.py -> site/index.html
build/check.py            node --check on the inline script
build/package.py          Player-facing release in dist/NITA-After-Hours (refuses pages with debug hooks)
server.py                 HTTP + /live (rooms), routes /tree, /campus; Origin check on all sockets
tree.py, campus.py        Tree store (SQLite) and campus chat
lockdown.py               Lockdown matchmaking
launch.py                 Local launcher; --share opens a Cloudflare quick tunnel
dev/                      serve.py --debug, cdp.mjs browser test runner, tests/*.mjs, sims
pipeline/, data/          Minecraft world -> tiles tools and the data they produced
```

Rules that keep it working are in `CLAUDE.md` (edit sources then build; exact-match hooks; added meshes join fog and culling;
games dispose what they create; game time not `setTimeout`; no third-party calls or personal data).

### Everyday loop

```
python build/build.py          # prints "ok <size>"
python build/check.py          # 0 failed
python -B -m unittest test_campus test_online test_tree test_lockdown     # 24 tests
python dev/serve.py --debug --port 8781
node dev/cdp.mjs dev/tests/sv_smoke.mjs --url http://127.0.0.1:8781/    # also sv_core, sv_systems, sv_creative,
                                                                         # sv_persist, sv_advanced, sv_stress, viewer
node dev/lockdown_sim.js 100                                             # bot-only Lockdown regression
python build/package.py        # release folder
```

### Server endpoints

| Path | Code | What |
|---|---|---|
| `/` and files | `server.asset` | Static site, gzip, Origin check for sockets |
| `/live` | `server.Room` | Rooms of up to 24: move, chat, emote, invite/accept, matches (`hit` for live sports, `result` for score games), party, cup, snow, Lockdown relay |
| `/tree` | `tree.py` | Tree notes, reactions, reports; CLI moderation `python tree.py reports|hide|restore` |
| `/campus` | `campus.py` | Server-wide chat; 1 line/s, 5 per 15 s, links blocked |

## Verified at handover

- Build ok, check 0 failed, 24 server tests pass, all Survival and viewer browser suites pass.
- Lockdown: 100 bot matches, 0 errors.
- Load: 48 simulated clients for 60 s, 38.6k messages sent, RTT median 15 ms / p95 47 ms, no errors.
- Real GPU: 60 fps idle and with 60 hostile mobs in Survival. Headless (SwiftShader) runs about 3 fps, which is expected.
- Campus chat checked by hand across an Explore tab and a Survival tab, then Room chat with the CAMPUS room.

## Known issues and gaps (the honest list)

1. **No permanent hosting.** The game has only been served from a laptop through tunnels. Cloudflare quick tunnels did not
   resolve on the phone-hotspot network used; serveo anonymous tunnels close after 10 minutes. Nobody can play while the host PC
   is off. This blocks any real launch. See Roadmap phase 0.
2. **Survival and Creative are single-player.** The most requested thing for an "open world" is building together.
3. **No identity or persistence for players.** No accounts, no saved progress across devices, guests reset on reconnect.
4. **Results are client-reported.** Match scores and bests can be forged. Fine among friends, not for public leaderboards.
5. **Moderation is thin.** Rate limits and link blocking only; no mute, kick, block or report in chat. Tree has reports + CLI.
6. **Explore has no goals.** Once seen, there is little reason to come back without friends online.
7. **Lockdown's host browser knows every role.** Trust problem in public games.
8. **Phones**: not measured on low-end devices since Survival landed. Tiles are 10 MB of base64.
9. Bloom loads from jsdelivr (three r128 examples); everything else is local.
10. Basketball Hard falls off steeply between ±0.02 s and ±0.04 s; Cricket Easy cannot be lost. Tune with `dev/sims.js`.

## Difficulty, measured (sports)

Bot timing error is Gaussian with the standard deviation shown; real players are roughly 0.04–0.07 s.

| Game | Easy | Normal | Hard |
|---|---|---|---|
| Cricket (win %, 30 runs each) | 100% even at ±0.10 s | 100% at ±0.04, 90% at ±0.07, 47% at ±0.10 | 87% at ±0.04, 23% at ±0.07 |
| Basketball (win %) | 100% at ±0.07 | 100% at ±0.04, 30% at ±0.07 | 80% at ±0.02, 0% at ±0.04 |
| Penalties (your kicks scored) | ~70–77% | ~60–74% | ~50–62% |

## Venues

| Game | Venue | cx, cz, floor y |
|---|---|---|
| Badminton x3 | ABV indoor hall | 1108/1121/1134, 292.5, 75 |
| Table tennis x2 | ABV indoor hall | 1150/1162, 292.5, 75 |
| Basketball | ABV dome | 1212, 330, 74 |
| Penalties | ABV stadium | 984, 247, 72 |
| Swimming | ABV aquatics | 1068.5, 306.5, 75 |
| Bench press, treadmill | ABV gym (56 machines from `data/gymlayout.json`) | 1116, 343.6 / 1110.5, 350.5, 75 |
| Cricket | RNT ground | 995, 866, 81 |
| Volleyball | RNT ground | 1020, 865, 81 |
| Tree of NITA | Knowledge Park | about 578, 1186 |

World bounds x 32..1887, z 64..2047, y 46..125. Share link format: `#at-x-y-z-yawDeg-(pitchDeg+90)-day|sunset|night-fly|walk`.

## History

1. Browser build from the Minecraft world; textures; sky and lighting restyle; tour, share links, photo mode.
2. Nine sports with venues, Christmas layer, difficulty tuned by simulation, memory and fog fixes.
3. Online play: rooms, avatars, chat, emotes, live matches, party, 4-player cup, department/hostel totals.
4. Tree of NITA, title screen, Lockdown, Snow Park (Winter update). Lights Out (hide and seek) was built and then removed.
5. Survival and Creative merged from a friend's branch (block light in the mesher, new block shapes, full sv_ layer).
6. Campus chat for the whole server, with room channels folded in.

## Rebuilding the world from a newer Minecraft release

1. Clone https://github.com/pragyaangaur/NIT-Agartala-Minecraft and download the world zip from its latest release.
2. `python pipeline/scan.py <repo>/tools/hand <world folder> <work dir>` produces voxel arrays plus `names.json`.
3. `python pipeline/export.py <repo>/tools/hand <work dir> <out dir>` produces `world.json` and `.bin` tiles; base64 them into `t_x_z.txt`.
4. `python pipeline/minimap.py` (from the parent of `out/`) produces `map.jpg`.
5. Re-check venue coordinates in `sp_core.js` / `sp_venues.js` and Survival's protected areas if the world changed.
