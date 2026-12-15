# Contributing to NITA After Hours

Fork the repository if you do not have write access. Clone your fork, create a branch with `git switch -c feature/short-name`, and keep each PR focused on one change.

## Where to work

| Location | Purpose |
| --- | --- |
| src/base/base.html | Camera, input, terrain, lighting and core viewer |
| src/modules/ | Sports, venues and seasonal effects |
| src/club.js, src/club.css, src/club.html, src/lobby.html | Online client, interface and lobby |
| src/lockdown/, lockdown.py | Lockdown mode: maps, simulation, bots, renderer, minigames, UI; server matchmaking |
| src/snow.js, src/winter.css | The Snow Park and snowballs |
| src/survival/, build/survival.py | Survival and Creative: blocks, items, recipes, world simulation, mobs, redstone, UI ([docs/SURVIVAL.md](docs/SURVIVAL.md)) |
| dev/cdp.mjs, dev/tests/ | Headless-Chrome browser tests for Survival, Creative and the viewer |
| src/home.js, src/home.css, src/fonts/ | Title screen: block logo, pixel icons, button textures and the rotating landmark backdrop |
| server.py | Room state, WebSocket events and match rules |
| src/campus.js, src/campus.css, campus.py | Campus chat: the server-wide channel, with room channels folded into the same box |
| build/build.py, build/club.py, build/survival.py | Assemble the browser client |
| site/ | Generated page, library, map and 64 terrain tiles |
| pipeline/, data/ | World conversion scripts and source data |

Edit client sources and rebuild. Include the resulting site/index.html in the same commit. Avoid editing generated HTML or vendored dependencies by hand.

## Before opening a pull request

Run from the repository root with Python 3.11+ and Node.js installed.

```sh
python build/build.py
python build/check.py
python test_online.py -v
python dev/serve.py --debug --port 8781
node dev/cdp.mjs dev/tests/sv_core.mjs --url http://127.0.0.1:8781/
python server.py
```

Check the relevant flows in [PLAYTEST.md](PLAYTEST.md). For multiplayer changes test with two separate windows. Include browser and hardware details for performance changes. Never commit tunnel credentials, chat logs or personal configuration.

Commit your changes and push your branch with `git push -u origin HEAD`. Open a pull request against main describing what changed, how to reproduce it and what you tested. Include screenshots for UI changes.
