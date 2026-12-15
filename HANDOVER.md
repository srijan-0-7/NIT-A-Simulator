> Archived solo version. See README.md for current setup.

# Handover: NIT Agartala in the browser (Christmas edition)

Status as of 15 December 2026. The "polish and fine-tune" phase is complete. The next phase is multiplayer, wish/gift/confession
notes on the KP Christmas tree, and more fun features.

## Where it lives now

- **Hosting anywhere else:** upload `site/` to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3, and so on). It needs plain HTTP(S).
  `file://` does not work because the browser blocks `fetch`. It loads three.js r128 from cdnjs, and on desktop UnrealBloom from jsdelivr,
  so the page needs internet access. To go fully offline, vendor those two scripts into `site/` and change the two URLs.
- **Source world:** https://github.com/pragyaangaur/NIT-Agartala-Minecraft (MIT). The browser version is new work; the repo had no web build.

## What is in it

**Explorer**
- First-person walk and fly with collision, plus break and place blocks (this session only, not saved).
- Original 16x16 pixel-art textures drawn in code (no Mojang assets).
- Sky with day, sunset (the default) and night: sun, moon, stars, blocky clouds and haze. Lit windows and lanterns glow at night.
- Places list, top-down map, and a sunset flyover tour (`#tour`).
- Share links to an exact spot and view.
- Photo mode with the HUD hidden.
- View-distance setting, touch controls on phones, and a lighter render path on mobile (no bloom).

**Christmas layer** (X key or the Festive button; the choice is remembered)
- Snow that stops under roofs.
- Twinkling fairy lights, coloured lanterns, and a large glowing tree in Knowledge Park with Merry Christmas signs.
- Desktop bloom and a soft vignette.

**Games** (G key or the Games button; E at a venue). Every game has Easy, Normal and Hard against the computer, and saves a personal best on this device.

| Game | Venue | Where (cx, cz, floor y) | How it plays |
|---|---|---|---|
| Badminton x3 courts | ABV indoor hall (east hall) | 1108/1121/1134, 292.5, 75 | Hit when the ring turns green, aim with A/D, Shift to drop |
| Table tennis x2 | ABV indoor hall | 1150/1162, 292.5, 75 | Same as badminton, after the bounce |
| Basketball 3-point shootout | ABV dome | 1212, 330, 74 | Hold, then release in the green band of the power meter |
| Penalty shootout | ABV stadium | 984, 247, 72 | Aim and hold for power, then dive as keeper; best of 5, then sudden death |
| 50 m freestyle | ABV aquatics (west hall, pool runs north-south) | 1068.5, 306.5, 75 | Alternate left and right in rhythm |
| Bench press | ABV gym (curved block) | 1116, 343.6, 75 | Press in the green band; weight climbs each set |
| Treadmill sprint | ABV gym | 1110.5, 350.5, 75 | Alternate feet for distance |
| Cricket chase | RNT ground | 995, 866, 81 | Swing when the marker is in the green band; 2 overs, 3 wickets |
| Volleyball | RNT ground | 1020, 865, 81 | Same as badminton; spikes on high balls |

The gym holds 56 machines laid out on its real floor (`data/gymlayout.json`): treadmills, bikes, cross-trainers, rowers, squat racks,
a Smith machine, a cable crossover, lat pulldowns, chest presses, leg presses, dumbbell racks, plate trees, punching bags, kettlebells, mats, benches and water coolers.

## Change log (each line was a published version)

1. Browser build from the Minecraft world: tiles, worker mesher, walk/fly, places, map.
2. Pixel-art textures.
3. Concept-art restyle: sky, clouds, haze, lighting and glow. The world geometry stayed the source of truth.
4. Sunset tour, share links, photo mode.
5. Badminton and table tennis.
6. Basketball, penalties, swimming, gym, cricket, volleyball. Christmas theme, sunset by default, polished indoor venues, Games menu.
7. Fix: badminton/TT and the pool were in each other's halls (swapped). The gym moved to the curved building and got 56 machines.
8. Fixes and polish:
   - Added objects now fade into the haze, are culled at a distance and wait for their ground to load (they used to float through the fog).
   - The volleyball ring sits above the sand.
   - Cricket gets a timing meter, a bowler run-up and slower pacing.
   - Difficulty was tuned by simulation.
   - Memory is freed after each game, a game error no longer freezes the page, quality adapts on slow machines, and failed tiles retry with backoff.
   - Game events were added for future multiplayer.

## Difficulty, measured

Bot timing error is Gaussian with the standard deviation shown; real players are roughly 0.04–0.07 s. Re-run `dev/sims.js` after any change.

| Game | Easy | Normal | Hard |
|---|---|---|---|
| Cricket (win %, 30 runs each) | 100% even at ±0.10 s | 100% at ±0.04, 90% at ±0.07, 47% at ±0.10 | 87% at ±0.04, 23% at ±0.07 |
| Basketball (win %) | 100% at ±0.07 | 100% at ±0.04, 30% at ±0.07 | 80% at ±0.02, 0% at ±0.04 |
| Penalties (your kicks scored) | ~70–77% | ~60–74% | ~50–62% |

Badminton, table tennis, swimming, bench press and treadmill were tuned with bots in earlier rounds and were not re-measured in the last round.

## Known issues and loose ends

- The phone layout was last checked before round 8. Round 8 changed no UI, but give it a pass on a real phone.
- Basketball Hard falls off steeply between ±0.02 s and ±0.04 s. Consider a target of 15 if testers find it too hard.
- Cricket Easy cannot be lost with any timing. That may be intended; raise the Easy target if not.
- The cricket camera looks steeply down at the pitch while a hit ball is in flight.
- Block edits and personal bests are local only (localStorage). Nothing is shared between players yet.
- The page depends on two CDNs (see above).
- `site/index.html` contains a `<meta name="claude:search">` tag used by the claude.ai artifact host. It is harmless elsewhere; drop it if you like.

## Next phase: notes for the design

The client is ready for a backend but has none. Suggested shape:

- **Presence and multiplayer:** a small WebSocket service (or a hosted realtime service) with one room per area or per venue. Clients send
  their position at 5–10 Hz and render other players with `mkPlayer`, interpolating between updates. Head-to-head games run on the
  existing game objects. The CPU side of `G` is replaced by the remote player's inputs, with the host client running `G.step` and
  broadcasting state. Hook in where `window.nitaEvents` fires `game:start` and `game:result`.
- **Tree notes (wish, gift, confession):** a moderated store (submit, then review or auto-filter, then publish), rendered as ornaments or
  cards hung on the KP tree (`xmasTree` in `sp_xmas.js`, tree at about x 578, z 1186). Confessions need anonymity by default, rate
  limits, a report button, and a clear content policy before launch.
- **Leaderboards:** `game:result` already carries `{game, level, win, title, best}`. Validate on the server (scores from the client can be forged).
- Keep the static `site/` on a CDN. Only the realtime and notes services need servers, so the explorer keeps working if they go down.

## Test checklist before shipping a change

1. `python build/build.py` prints ok, and `python build/check.py` reports 0 failed.
2. `python dev/serve.py --debug`, and wait for the campus to load. The console must be free of errors.
3. Views:
   - `#at-1116-77-345-12-107-sunset-fly` (gym)
   - `#at-1113-77-308-356-74-sunset-fly` (courts)
   - `#at-1085-77-309-78-81-sunset-fly` (pool)
   - A high far view toward the KP tree, for example `nitaView(800,120,900,0.63,-0.12,true,1)`. Nothing should float in the haze.
4. Start and finish each of the nine games once. Esc and Leave return you to the venue.
5. `memCheck()` from `dev/sims.js`: geometry and texture counts stay flat.
6. Check on a phone or with a 375x812 viewport: touch buttons appear and the meter sits on the left.

## Rebuilding the world from a newer Minecraft release

The big inputs are not in this pack: the 100 MB world zip, the repo clone and the 1.2 GB scan arrays. Rebuild them:
1. Clone the repo and download the world zip from its latest release.
2. `python pipeline/scan.py <repo>/tools/hand <world folder> <work dir>` produces voxel arrays plus `names.json`.
3. `python pipeline/export.py <repo>/tools/hand <work dir> <out dir>` produces `world.json` and the tiles (as `.bin`). Base64 them into
   `t_x_z.txt` for hosts that reject binary files.
4. `python pipeline/minimap.py` (run from the parent of `out/`) produces `map.jpg`.
5. `pipeline/bld.py` and `pipeline/roofs.py` are helpers that locate buildings and roofs (used to place venues and the gym).
Venue coordinates in `sp_core.js` and `sp_venues.js` are tied to this world. Re-check them if the world changes.
