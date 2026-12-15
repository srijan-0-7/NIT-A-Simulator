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

## What's playable

- Explore with guest avatars, room and party chat, emotes and teleport requests.
- Play live badminton, volleyball or table tennis. Watch courts, request a rematch or organize a cup.
- Compare individual scores or times in basketball, swimming, cricket, penalties and gym events.

This beta is intended for trusted friends. Room state is temporary. Guest identities and individual challenge scores are unverified.

## Contribute

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the source map, build commands and pull request workflow. The [playtest checklist](PLAYTEST.md) lists device, performance and networking tests that still need coverage.

## Credits

Campus based on the [NIT Agartala Minecraft world](https://github.com/pragyaangaur/NIT-Agartala-Minecraft). See the in-game credits for map attribution, [Three.js license](THREE-LICENSE.txt) and [websockets license](websockets/LICENSE). The original handover describes the earlier solo version.

