# Survival and Creative modes

The campus page has three ways in. **Survival** and **Creative** are on the launch screen next to the viewer button,
and **Explore the campus** (the viewer) and **Play with friends** (multiplayer) are unchanged. Survival and Creative are
single-player. They run on the real campus tiles, and every change is saved in the browser.

## How it is built

- `src/survival/sv_*.js` hold the game. `build/survival.py` joins them, in this order, into one closure,
  `const SV=(()=>{...})()`: core, registry, recipes, world, player, entities, mobs, interact, redstone, ui.
  `build/build.py` calls it, so the everyday loop is still `python build/build.py` then `python build/check.py`.
- `src/survival/sv.html` and `sv.css` hold the HUD, inventory screens and menus.
- In this build the Survival and Creative buttons sit below Explore and Play with friends on the block-style title screen,
  with their own pixel icons. Starting a world closes the title screen through `showIntro(false)` so its landmark fly-through
  stops and hands the camera back. Snowballs, the Tree of NITA (Y) and the Snow Park's snow, snowmen and forts are off in
  Survival and Creative, because those are meshes over ground the player can now dig.
- `survival.py` also patches a few base hooks (mouse, keys, frame, block edits). Each one is gated on `SV.on`, so the viewer runs
  exactly as before when no survival world is open.
- **Blocks.** The 221 campus palette ids stay as they are. New block types take runtime ids 221..254 when first used (`rid()`).
  Id 255 is the buried filler. When mined, it is treated as stone with depth-weighted ores, so digging under campus gives a mine.
- **Edits.** These go to an edit log (tile → index → id) and are re-applied whenever a tile loads. They are saved to IndexedDB (`nita-survival`),
  together with the player, inventories, block entities (chests, furnaces and so on), scheduled ticks, mobs, time, weather and rules.
  There is one world per mode. **New world** on the launch screen wipes it.
- **Simulation.** The world tick runs at 20 TPS on game time. It handles scheduled ticks (fluids, redstone), random ticks (crops,
  grass, leaves, saplings, fire, ice) and neighbour updates. Nothing in gameplay uses `setTimeout`.
- **Data.** Blocks, items, tools, armour, food, enchantments, recipes (552), smelting, brewing, mobs and loot are data tables
  in `sv_registry.js`, `sv_recipes.js` and `sv_mobs.js`. Each block carries hardness, blast resistance, tool and tier, drops,
  solidity, transparency, light, sound, shape and use. Item and block textures are original pixel art drawn in code.
- **Block light.** Light from torches, lanterns, glowstone and similar blocks is propagated in the chunk mesher.
  `lightNear()` (used for mob spawning and crops) also sees sources placed since the last remesh.

## Controls (rebindable in Settings)

| Action | Default |
|---|---|
| Move, jump, sneak, sprint | W A S D, Space, Left Shift, Left Ctrl (or double-tap W) |
| Mine / attack, use / place | Left mouse, right mouse |
| Hotbar | 1-9 or mouse wheel. Middle click picks a block |
| Inventory, drop, swap hands | E, Q (Ctrl+Q for the stack), F |
| Debug info, camera view, pause | F3, F5, Esc |
| Creative flight | double-tap Space |

## Status: what works

Every item below is covered by an automated browser test (see the testing section).

- **Player.**
  - Movement: walking, sprinting, sneaking (no walking off edges), step-up, swimming and diving, ladders and vines.
  - Physics: ice slip, soul sand and cobweb slow, and knockback.
  - Fall damage, counted from the actual distance fallen.
- **Status.**
  - Health with half hearts, hunger, saturation and exhaustion, natural regeneration and starvation.
  - Oxygen and drowning.
  - Armour points, XP and levels, and status effects.
  - Damage flash, death screen and respawn at the bed or world spawn. Keep inventory is a rule.
- **Mining.**
  - Hardness, tool speed and the tier needed for drops, with Efficiency and Haste.
  - Mining is slower underwater and in the air.
  - Crack overlay, particles and sounds. Drops are picked up automatically.
- **Placing.**
  - Face placement with a preview and a check against the player's body.
  - Orientation for logs, stairs, slabs, doors, beds, torches, ladders, levers and so on.
- **Inventory.**
  - Hotbar, 27 slots, armour and off-hand slots, and a character preview.
  - Drag, split, combine and shift-click, with tooltips.
  - The Creative palette has search.
- **Crafting.**
  - 2×2 and 3×3 grids, with shaped, shapeless and tag ("any planks") recipes and a recipe book.
  - Furnace, blast furnace and smoker, with fuel, progress and XP.
  - Also crafted or worked: stonecutter, grindstone, smithing table, composter and cauldron.
- **Tools and combat.**
  - Tools: six tiers with durability and breaking. Shears, flint and steel, buckets, fishing rod.
  - Weapons and defence: bow (charge), crossbow, trident, shield.
  - Melee: cooldown, critical hits, knockback.
  - Armour: six materials with reduction and wear.
- **Enchanting.**
  - Enchanting table: bookshelves, three offers, lapis cost.
  - Anvil: repair, rename, combine and books.
  - Effects: Protection family, Feather Falling, Respiration, Aqua Affinity, Sharpness/Smite/Bane, Efficiency, Unbreaking,
    Fortune, Silk Touch, Mending, Knockback, Fire Aspect, Looting, Power, Punch, Flame, Infinity and others.
- **Farming.** Hoe tilling, hydrated farmland, seeds and crops, bone meal and trampling.
  Melon, pumpkin, sugar cane and cactus grow. Saplings grow into trees.
- **Fluids.**
  - Water and lava sources and flowing levels, spreading, draining and waterlogging.
  - Buckets. Lava touching water makes obsidian or cobblestone.
  - Fire spreads and burns out. Water puts out burning entities.
  - Underwater fog, tint and bubbles.
- **World.**
  - 20-minute day/night with sun, moon and stars. Rain and thunder, with lightning.
  - Grass spreads, leaves decay, ice melts when broken, and beds skip the night.
- **Mobs.**
  - Passive: cow, pig, sheep, chicken, rabbit, horse, wolf and cat. Hostile: zombie, skeleton, spider, creeper, enderman, slime, witch and drowned.
  - AI: grid pathfinding, chasing with line-of-sight memory, fleeing, breeding and taming.
  - Loot and XP. Skeletons shoot. Zombies burn in daylight.
  - Creepers explode. Explosions break blocks, respect blast resistance and hurt the player.
  - Spawning follows light: hostile mobs spawn only in the dark, outdoors at night, in buildings at night, or in mines you dug.
    The spawn rate is a setting.
- **Redstone.**
  - Sources and wiring: dust with signal strength, torches, repeaters, comparators (also reading containers), levers, buttons, pressure plates.
  - Outputs: lamps, pistons and sticky pistons, doors, trapdoors and TNT.
  - Automation: observers, dispensers, droppers, hoppers and daylight sensors.
- **Brewing.** Brewing stand with blaze-powder fuel, base and modifier potions. Drinking applies the effect and returns the bottle.
- **Campus protection.** By default the game venues and key landmarks cannot be broken or blown up.
  The Rules menu can widen protection to every original campus building or turn it off. Creative ignores it.
- **UI.**
  - Pause menu with Settings: sensitivity, FOV, volumes, render distance, graphics, view bobbing, auto-jump, spawn rate,
    key rebinding, fullscreen.
  - World rules, death screen, F3 debug.
  - Touch buttons on phones.
- **Audio.** All sound is synthesized with WebAudio: steps by surface, mining, placing, eating, chests, mobs, combat, water, rain and thunder.

## Status: not done or partial

- **Nether and End dimensions are not implemented.**
  - The registry has their blocks (netherrack, soul sand, basalt, blackstone, end stone, purpur, obsidian, crying obsidian, chorus).
    They can be placed, mined and found in the Creative palette, and some show up as loot.
  - There are no portals and no second world.
  - The architecture allows it: the edit log and saves are keyed per world, so a dimension would be one more world record
    with its own generated tiles.
- **Decorative-only blocks.** Ender chest, loom, cartography table, fletching table, lectern, beacon, respawn anchor, jukebox and rail
  place and break normally. Using one shows "a decorative block for now"; none of them has an interface yet.
- **Not present:** double-click to collect a stack, snow and ice forming in cold weather, item frames, signs you can write on, minecarts, villagers, double plants as two-block items, and the Nether mobs.
- **Light.** Block light is real and lights the meshes. Sky light is one time-of-day and weather level plus an open-sky check per cell, not a flood fill.
- **Mob textures.** Mobs are original box models with flat colours, not textured skins.
- **Performance.**
  - Each block edit remeshes only its chunk (and a neighbour on an edge) in the worker.
  - Mobs beyond the simulation range freeze, and the mob cap scales with the spawn-rate setting.
  - Not yet measured on low-end phones.

## Testing

Tests drive headless Chrome over CDP and need Node 18+ and Chrome or Edge.

```
python dev/serve.py --debug --port 8781
node dev/cdp.mjs dev/tests/sv_core.mjs --url http://127.0.0.1:8781/
```

| Test | Covers |
|---|---|
| `sv_smoke` | The page loads, Survival starts and the HUD appears |
| `sv_core` | Mining by hand, drops, inventory, 2×2 crafting, placing, reload persistence |
| `sv_systems` | Hunger, eating, regeneration, starvation, falls, swimming, drowning, buckets, water flow, tool tiers, durability, ores, furnace, recipes, chests, zombie combat, day/night, death and respawn |
| `sv_creative` | No damage, palette, instant break, flight, separate inventories |
| `sv_persist` | Saving and reloading the world, player and containers |
| `sv_advanced` | Farming, armour, shield, bow, creeper and protection, enchanting, anvil, redstone, piston, door, bed, ladder, light, saplings, lava, rain |
| `viewer` | The viewer and all mini-games still work with the survival layer built in |
| `sv_stress` | Three simulated days, 4 800 block edits, 120 hostile mobs, 25 explosions, a large save, GPU memory and frame rate against a baseline |

`SV.debug` (the internals the tests use) is not in the shipped page. `dev/serve.py --debug` splices it into the survival
closure when it serves the page, and `build/package.py` refuses a page that contains a debug hook.
Headless Chrome renders in software, so frame rates there are only compared with the same run's baseline. On a real GPU
the layer held 60 fps, including with 60 hostile mobs around the player.

`dev/tests/sv_dbg.mjs` runs ad-hoc probes. Set `PROBE` to a file of `---`-separated snippets, which run inside the survival closure.
Keep the debug server on its own port if another copy of the game already uses 8765.
