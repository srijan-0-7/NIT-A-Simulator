# NITA After Hours

Explore a voxel recreation of NIT Agartala with friends. Fly across campus, visit Knowledge Park, play nine sports, or host a four-player knockout cup.

## Start the game

Use Python 3.11 or newer. Three.js and the Python WebSocket dependency are included.

```sh
git clone https://github.com/srijan-0-7/NIT-A-Simulator.git
cd NIT-A-Simulator
python server.py
```

Open [localhost:8765](http://127.0.0.1:8765). On Windows you can also double-click **Play.cmd**. To test multiplayer locally, open two browser windows, select **Play with friends**, and join **CAMPUS** with different names.

For remote play, see [hosting and controls](START-HERE.md). Multiplayer needs the Python server and WebSocket support at `/live`. Static hosts support solo play only.

## Tree of NITA

Visit Knowledge Park to hang messages, react to shared ornaments and browse previous years. The tree is shared across all rooms on one server. See [privacy, backups and moderation](START-HERE.md#tree-of-nita) before inviting students.

## Lockdown

A social deduction mode set inside one campus building at a time: the CSE Department, Central Library,
Administrative Block or Civil Engineering Department. Students do tasks; hidden impostors freeze them,
use the ducts and sabotage the building. Report frozen students, call meetings and vote. Open it from
the Games panel. Play with bots anywhere, or online with 4 to 10 players where bots fill the empty seats.
See [the design plan](docs/LOCKDOWN-PLAN.md).

## Survival and Creative

Single-player Survival and Creative modes on the real campus: mine, build, craft, farm, smelt, enchant, brew,
wire redstone and fight mobs at night. Choose **Survival** or **Creative** on the title screen. Your world is saved
in the browser, so it works on static hosts too. Venues and landmarks are protected by default.
See [docs/SURVIVAL.md](docs/SURVIVAL.md).

## The Snow Park

**Snowballs**: press T anywhere on campus to throw one at friends, campus students or the snowmen in the Snow Park around the Tree of NITA, in any mode.
See [the winter update plan](docs/WINTER-UPDATE-PLAN.md).

## What's playable

- Talk to everyone on the server in campus chat (Enter) from any mode, with room, nearby and party chat once you join a room.
- Explore with guest avatars, emotes and teleport requests.
- Play live badminton, volleyball or table tennis. Watch courts, request a rematch or organize a cup.
- Compare individual scores or times in basketball, swimming, cricket, penalties and gym events.

This beta is intended for trusted friends. Room state is temporary. Guest identities and individual challenge scores are unverified.

## Contribute

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the source map, build commands and pull request workflow. The [playtest checklist](PLAYTEST.md) lists device, performance and networking tests that still need coverage.

## Credits

Campus based on the [NIT Agartala Minecraft world](https://github.com/pragyaangaur/NIT-Agartala-Minecraft). See the in-game credits for map attribution, [Three.js license](THREE-LICENSE.txt), [websockets license](websockets/LICENSE) and the [Pixelify Sans font license](src/fonts/OFL-PixelifySans.txt) (SIL OFL 1.1). The original handover describes the earlier solo version.


## Project status and roadmap

See [HANDOVER.md](HANDOVER.md) for the current state and [docs/ROADMAP.md](docs/ROADMAP.md) for the plan to finish the game.
