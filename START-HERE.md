# NITA After Hours • friends playtest

Extract the whole ZIP. Use Python 3.11 or later on the host. Python 3.12 was tested. The Python WebSocket library and Three.js are included. Friends need only a current WebGL browser.

## Start

* Double-click Play.cmd for local play. To try both sides, open http://127.0.0.1:8765 in two separate windows. Give each player a different name and join CAMPUS.
* To play over the internet, close Play first, then double-click Host-Friends.cmd. It looks for cloudflared on PATH or the previously verified Windows client in Downloads/Campus-Share. If unavailable, install cloudflared from Cloudflare. Network access to Cloudflare is required. Keep the window open. Stop with Ctrl+C.
* Use the public URL printed after the world metadata check. Open that same public URL on the host before using Copy invite. A localhost invite works only on the host device.
* For other systems use python launch.py or python launch.py --share. For a persistent host run python server.py with HOST and PORT set by the platform, behind HTTPS with WebSocket upgrade support on /live. Use one process. Static hosting can only provide solo play.
* Opening index.html directly will not work. Keep the site folder intact.

## First match

Choose Play with friends, choose a name, jersey, hair, department and hall, then join CAMPUS or create a private code. O opens People. Enter opens chat; Tab switches between Campus, Room, Nearby and Party. Nearby reaches 40 blocks. Visit requests require the other player's acceptance. With the cursor locked, Esc returns to the menu. Map, Places, Sports and the sunset tour are also available there.

Under People choose a sport and Challenge. Accept within 30 seconds. Both courts must load. For live events, press Space or click when the ring turns green. Shift or right click plays short. Aim with A or D. On mobile use the touch controls. Players run automatically. The first side to seven wins. Missed serves time out. Use Esc or Leave Court to withdraw. Watch an active court under Matches.

* Badminton and volleyball support 1v1 and alternating-contact 2v2. Table tennis supports singles. The live games use arcade timing and server-controlled turns. Solo rules differ.
* For four players, invite three players to your party, then select 4 players or 4-player cup and challenge one party member. Everyone must accept. Doubles pairs the first and third listed in match order. Cups run two singles semifinals and a final. Stay available for the final.
* Basketball, cricket, penalties, swimming, bench and treadmill compare separate simultaneous attempts on normal difficulty. Swimming also accepts four players. Wait for everyone to finish. Withdrawing closes the challenge.
* Match wins give a floating gold star visible to other players. Weekly department and hostel totals reset at Monday UTC, when the room empties, or on restart. Individual streaks reset on loss or disconnect.

## Limits

This build is for trusted friends. Anyone with the tunnel URL can visit. Rooms use guest names and invite codes, with no real identity verification or moderation service. Keep personal information out of chat. Social state lives in server memory. Challenge results are client reported. The 24-player room limit is a cap, not a tested capacity. World edits remain local. Rejoining after a disconnect creates a fresh guest. No story chapters or shared tree messages are included.

## Performance

Auto quality adjusts the pixel budget after sustained frame time changes. High detail raises the ceiling. Battery saver and Near view reduce load. Give terrain a few seconds to stream after teleporting. If WebGL is unavailable, check hardware acceleration. The game requires a modern browser with DecompressionStream, WebGL and Web Workers for best results.

Run python build/build.py to regenerate site/index.html after changes to src. python build/check.py requires Node.js. python test_online.py runs the network and tile tests. See PLAYTEST.md for the release checklist. Earlier handover notes describe the original project.

Original campus world and credits remain in the in-game controls panel. Three.js r150 and websockets 15.0.1 licenses are included.

## Tree of NITA

Approach the Knowledge Park tree and press Y. (The title-screen shortcut is hidden for now; its button is still in src/club.html with the hidden attribute.) Every new message needs a choice of your name or anonymous, plus your branch; it appears on the tree for everyone at once, with Festive on or off. Select a 3D ornament or its entry in the list to read it. With more than 72 messages the tree rotates through all of them every 30 seconds; Newer and Older in the list reach every message. Rotate using the arrows. Each page displays 72 ornaments across four sides. Choose a year to browse earlier messages. A one-minute lighting sequence starts at midnight IST every day.

On the hosted claude.ai page the tree keeps messages in the page's own shared storage: people signed in with access to the page can hang messages, and reactions and reports need the Python server. With the Python server, it needs WebSocket upgrades for /tree as well as /live. Everyone on this server shares the tree, even players in private rooms and solo explorers. Gift notes are public. All seven types support anonymous posting. Snowflakes are always anonymous. Other named messages use an unverified display name. Anonymous notes store no author name. A hash of a random browser key links notes, reports and reactions for ownership and throttling. This is pseudonymous, and clearing browser storage loses deletion access. Use HTTPS for remote play.

The SQLite database defaults to tree.sqlite3 beside server.py. Set NITA_TREE_DB to a persistent writable path for hosted use. Back up with SQLite's backup API. Exclude the database and its journal files from distribution. Years roll over on 1 January IST. Earlier years are read-only except reporting, moderation and author removal. The archive lasts only as long as the database and backups.

### Host moderation

Use a second terminal in the project directory, with the same NITA_TREE_DB setting as the running server. Replace 42 with a reported ID.

    python tree.py reports
    python tree.py hide 42
    python tree.py restore 42

Three distinct browser keys reporting a message automatically hide it for review. Restore clears its reports. Author removal clears the text and name and cannot be undone through moderation. Browser-based limits allow one post per 30 seconds and one active reaction per message. Duplicate messages within 24 hours, common web links and long repeated characters are rejected. These controls can be bypassed with fresh browser identities. Review reports regularly and use stronger identity controls before an unrestricted launch.

Run python -B -m unittest test_tree test_online for the isolated tests. Tests never use the real archive.

## Lockdown

Open Games (G) and choose Lockdown, or press Lockdown in the Online panel. Pick a building, the player
count (4 to 10), impostors and timers.

* Play with bots works offline and on static hosts.
* Quick match needs the Python server: everyone in the room who presses it within 12 seconds is matched,
  and bots fill the remaining seats (6 by default). Start with my party puts your whole party in one match.
* Controls: WASD or arrows to move, E use, R report, Q freeze, V vent (A/D to switch duct), F sabotage,
  M map, Esc menu. Phones get a joystick and on-screen buttons.

The first player in an online match hosts it: their browser runs the game and the server relays it.
If the host leaves, the match ends. The host's browser knows every role, so play with people you trust.
Run `node dev/lockdown_sim.js 200` for bot-only regression matches and `python -B -m unittest test_lockdown`
for the matchmaking tests.

## Campus chat

* Campus chat is one channel for everyone on this server, whatever they are doing: exploring, in Survival or Creative,
  playing a sport, in any room or in none. Press Enter to open it, Enter to send, Esc to close. Phones get a Chat button.
* Once you join a room, Tab switches the same box between Campus, Room, Nearby and Party.
* Your name comes from the Play with friends profile. Type `/name Something` in the chat to change it.
* Messages live in server memory only. New arrivals see the last 40. One line a second, links are blocked, and it is
  hidden during Lockdown, matches and photo mode. It needs the Python server: static hosts have no campus chat.
* There is no moderation beyond those limits. Keep it to friends, as with room chat.

## Survival and Creative

* Choose Survival or Creative on the title screen. Both are single-player and work without the server.
* Survival: hold left click to mine, right click to place or use, E for inventory and crafting, Q drop, F swap hands,
  1-9 or the wheel for the hotbar, F3 debug, F5 camera, Esc pause and Settings. Creative: E opens every item,
  double-tap Space to fly, blocks break instantly.
* The world, inventories and containers are saved in this browser (IndexedDB). New world on the title screen deletes it.
  Clearing site data also deletes it. Quitting to the title screen saves first.
* Game venues and key landmarks cannot be broken. The Rules menu can widen or turn off that protection.

## The Snow Park

* Snowballs: press T (or Throw on phones) anywhere on campus. Hit other players, campus students or the Snow Park snowmen around the Tree of NITA.
