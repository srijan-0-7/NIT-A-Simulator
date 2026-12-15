# NIT Agartala in the browser: working notes for Claude

A WebGL block-world explorer of the NIT Agartala campus, converted from the open Minecraft world at
https://github.com/pragyaangaur/NIT-Agartala-Minecraft (MIT). It is a static site with no server and no build step at runtime:
one `index.html`, three.js r128 from a CDN, and the world as 64 lazily loaded tiles. It ships with nine arcade
mini-games at real campus venues and a Christmas theme. Read `HANDOVER.md` for the project's status and what comes next.

## Layout

```
site/            The deployable page. Serve this folder as-is. site/index.html is GENERATED; do not hand-edit it.
  index.html     Viewer + games (~172 KB, all inline JS/CSS)
  world.json     Bounds, block palette (221), named places, people, signs
  tiles/         t_<tx>_<tz>.txt: 64 tiles, 256x256x80 voxels each, gzip then base64 (about 10 MB total)
  map.jpg        Top-down map for the Map panel
src/base/base.html   The viewer before the games/Christmas layer. Edit core viewer code (mesher, player, sky, UI) HERE.
src/modules/sp_*.js  The games + venues + Christmas + polish layer, concatenated in this order:
                     core, racket, hoops_pens, more, venues, xmas, polish
build/build.py   base.html + modules + exact-match hook patches, then build/club.py (online client, tree, title screen,
                 Lockdown, Snow Park) and build/survival.py (Survival/Creative) patch the result -> site/index.html
src/survival/     Survival/Creative layer (sv_*.js, sv.html, sv.css), joined by build/survival.py. Status: docs/SURVIVAL.md
dev/tests/        Headless-Chrome tests over CDP: node dev/cdp.mjs dev/tests/<name>.mjs --url http://127.0.0.1:<port>/
build/check.py   node --check on every inline script
build/history/   Older patch scripts already baked into base.html. Reference only; do not re-run them.
dev/serve.py     Local static server (add --debug to expose window.nitaDbg and SV.debug; --port N)
dev/sims.js      Console difficulty simulations and a memory check
pipeline/        Python tools that turned the Minecraft world into tiles (scan, export, minimap, building finder)
data/            Gym machine layout and the names/signs/people lists the exporter produced
```

## Everyday loop

```
python build/build.py      # must print "ok <size>"
python build/check.py      # must report 0 failed
python dev/serve.py --debug
```
Open http://127.0.0.1:8765/ and wait about 10 s for "Explore the campus". Test from the console with:
- `nitaDbg` (from `dev/serve.py --debug` only) to drive games; `nitaDbg.ev(src)` runs code in the page's scope, for example `player.p.set(x,y,z)`. `tod` is 0 day, 1 sunset, 2 night.
- `nitaDbg.startGame(nitaDbg.VENUES.find(v=>v.k==='cricket'),1)` to start a game. The second argument is the level: 0 Easy, 1 Normal, 2 Hard.
- `nitaDbg.game` for live game state, and `nitaDbg.endGame(true)` to end it.
- `nitaDbg.renderer.info.memory` for memory counts, and `dev/sims.js` for difficulty runs.

Keep the browser tab visible while testing. Hidden tabs throttle timers to a few Hz and stop rAF, so bots and games misbehave.

## Rules that keep it working

1. **Edit sources, then build.** Change `src/modules/*.js` or `src/base/base.html`, never `site/index.html`.
   `build.py` applies each hook with an exact string match that must occur exactly once. If it stops with
   `count 0 for: ...`, a change in base.html broke a hook anchor, so update the anchor in build.py.
2. **Module order matters.** Later modules use names from earlier ones. `sp_polish.js` is last because it references
   `glowMatF`, `xmas`, `bloom`, and `composer` from `sp_xmas.js`. Top-level `const`s are in the temporal dead zone until
   their module runs, so code that runs at load must only touch names defined above it.
3. **Anything drawn on top of the blocks must join the fog and culling.** Block chunks fog in their own shader.
   Added three.js objects get `scene.fog`, which `syncFog()` keeps in step every frame. They must also be culled:
   build venue meshes inside `collectDecor(()=>{...})` (as `buildVenues` does) or call `decor(obj)`. Otherwise they
   show through the haze from far away and look like they float. That was a real shipped bug.
   Additive glows (sprites, points) go through `fadeFog(mat)` so they fade out instead of turning fog-coloured.
4. **Games free what they create.** `endGame` removes and disposes `G.objs`. Push every mesh a game creates mid-play
   onto `G.objs` (or dispose it yourself, as basketball does for loose balls). Shared materials are kept in `disposeObj`'s keep-set.
5. **Use game time, not `setTimeout`, for gameplay.** `G.t` advances only while the game steps. Real-time timers
   drift on tab switches and break the fast-forward simulations. The only `setTimeout`s left are cosmetic countdown flashes
   and they all guard with `game===G`. (Basketball waits for its countdown before `state` becomes `'play'`; sims set it directly.)
6. **Stay inside what a static host accepts.** The original host (claude.ai artifacts) only accepts .html/.js/.json/.txt/.jpg,
   which is why tiles are base64 `.txt`, not `.bin`. Nothing needs a backend today.
7. **No personal data in code, URLs or requests.** Do not add analytics or third-party calls without the owner's say-so.

## Coordinates and conventions

- World x 32..1887, z 64..2047, y 46..125. Tiles are 256 blocks square (`tileKey`, `getB`, `setB`). Chunks are 32x32 and meshed in a Web Worker.
- Yaw 0 looks toward -z and positive yaw turns toward -x. In walk mode `player.p` is the feet; in fly mode it is the eye.
- Share link: `#at-x-y-z-yawDeg-(pitchDeg+90)-day|sunset|night-fly|walk`, for example `#at-1116-77-345-12-107-sunset-fly`. `#tour` starts the flyover.
- Sunset (`tod=1`) is the default. The X key, the Festive button and localStorage `nita-festive` toggle the Christmas layer.
- Block edits that must wait for a tile to load go through `clearBlocks(...)`. `applyEdits()` runs every 30 frames.

## Game framework (src/modules/sp_core.js)

- `VENUES`: `{k, n, cx, cz, y, hx, hz}`, where y is the floor surface. Walking into a venue box shows the "Press E" prompt (`checkVenue`).
- `GAMES[k] = {title, verb, make(v,lv)->G, btns, exit:[dx,dz], desc, keys, touch}`.
- The game object `G` has `step(dt)` and `hud()->[big, small]`, plus optional `start`, `end`, `down(key)`, `up(key)`, `aim(nx,ny,click)` and `objs`.
  It also carries `btns`, `noTapHit`, `best` (number to save; swimming saves time, so lower is better), `dirty` (re-render the HUD) and `state`
  (`'play'`, then `finish(win,title,sub)` sets `'over'`).
- Input: `KEYMAP` maps Space/J to button 0 and Shift/K to button 1, and A/D/arrows send `'left'`/`'right'`. Mouse and touch go through `mouseGame` and `aimRay`.
- Helpers: `meter(show,val,[lo,hi],label)` (power/timing bar), `flash(text,ms)`, `sfx(name)`, `mkPlayer`, `ball`, and `MB()` (a box/cylinder/quad mesh builder).
- Events: `window.nitaEvents` fires `game:start` and `game:result`. That is where multiplayer and leaderboards plug in.

## Tuning

Change difficulty numbers only together with a simulation run from `dev/sims.js`, and record the result in HANDOVER.md.
Targets: Easy is winnable by anyone. Normal is won by most players with ~0.05 s timing. Hard needs ~0.03 s.
