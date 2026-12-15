# Lockdown: a social deduction mode for NITA After Hours

A campus building is locked down for the night. Students must finish their jobs before the impostor
among them freezes everyone. The mode borrows the rules of the hidden-impostor genre (tasks, vents,
reporting, emergency meetings, voting, ejections, sabotage, ghosts). Its characters, maps, tasks, art
and sound are original to this project: the campus avatars, real NIT Agartala buildings, and a winter
twist where the impostor freezes victims in ice instead of killing them.

## 1. Pillars

1. **One building per match.** Each match takes place inside one instanced interior (CSE Department,
   Central Library, Administrative Block, Civil Engineering Department). Interiors are never part of
   the open world; only players in the match can see them.
2. **Always a full lobby.** At least 4 players per match. Real players are matched together first,
   then bots fill the empty seats. Bots must look and play like people: they do tasks, report,
   argue in meetings and vote on evidence.
3. **Readable and polished.** Angled top-down camera, line-of-sight vision, clean HUD, smooth
   animations, a sound for every key moment, keyboard, mouse and touch controls.
4. **Works everywhere.** Solo against bots works on any static host (including the claude.ai page).
   Online matches use the existing Python server.

## 2. Rules

| Item | Default | Range |
| --- | --- | --- |
| Players | 6 (quick match), 4 minimum | 4–10 |
| Impostors | 1 (2 from 7 players) | 1–3, at most a third of the lobby |
| Tasks per student | 5 | 3–8 |
| Freeze cooldown | 30 s (10 s at the start) | 10–45 s |
| Discussion / voting | 30 s / 30 s (bots only: 15 s / 20 s) | 0–90 s |
| Emergency meetings | 1 per player, 15 s cooldown after each meeting | |
| Student / impostor vision | 6.5 / 8.5 cells (2.4 during Lights Out) | |

* **Students** win when all student tasks are done (ghosts keep working) or every impostor is ejected.
* **Impostors** win when they equal or outnumber living students, or a critical sabotage runs out.
* **Freeze** (the kill): an impostor next to a student freezes them in an ice block. The ice block is
  the body. The victim becomes a ghost.
* **Report**: a living player near a visible ice block calls a meeting.
* **Emergency meeting**: press the bell on the meeting table.
* **Meetings**: everyone is pulled to the table. Discussion (chat), then voting (one vote or skip).
  The most votes ejects that player, ties and skips eject nobody. Ejection shows whether the player
  was an impostor (configurable later).
* **Vents** (maintenance ducts): impostors only. Enter, hop along linked ducts, exit.
* **Sabotage** (impostors, 30 s cooldown, not during meetings):
  * *Lights Out*: student vision shrinks until someone fixes the switchboard.
  * *Lock doors*: one room's doors shut for 10 s.
  * *Server Meltdown* (critical): two consoles must be held at the same time within 45 s.
* **Ghosts** pass through walls, see everything, finish tasks (students), chat only with ghosts.

## 3. Maps

Each map is a grid (about 72 × 46 cells, 1 cell = 1 m) described as rooms, corridors and doors.
A generator carves floors, raises walls, cuts doors, furnishes rooms by style, then checks that every
task, vent and door is reachable from the meeting table.

| Building | Meeting room | Rooms (selection) |
| --- | --- | --- |
| CSE Department | CSE Canteen | Server Room, Networks Lab, Programming Lab, HOD Office, Faculty Cabins, Electrical Room, Store, LH-101, AI & Project Lab, Xerox, Seminar Hall |
| Central Library | Reading Hall | Stacks A/B, Periodicals, E-Library, Archives, Librarian's Office, Binding Room, Issue Counter, Server Room, Electrical, Rare Books |
| Administrative Block | Conference Room | Director's Office, Accounts, Exam Cell, Records, Reception, Security, Dean's Office, Electrical, Server Room, Pantry |
| Civil Engineering | Drawing Hall | Surveying Lab, Materials Testing Lab, Concrete Lab, Fluid Mechanics Lab, HOD Office, Model Room, Electrical, Store, Seminar Hall |

Room styles (lab, server, canteen, office, class, store, electric, library, seminar, xerox, workshop)
decide floor pattern and furniture. Vents form 3–4 small networks per map.

## 4. Tasks (minigames)

| Type | Example names | Interaction |
| --- | --- | --- |
| wires | Patch network cables | Connect four coloured ports by dragging |
| simon | Reboot the server | Repeat a growing light sequence |
| debug | Fix the failing build | Pick the buggy line of code |
| transfer | Download marks / Upload marks | Progress bar, must stay at the console; two stations |
| fill | Refill the water cooler | Hold to fill, stop inside the target band |
| sort | File the records | Tap items in ascending order |
| dial | Calibrate the projector | Rotate a dial to match the target |
| wipe | Clean the whiteboard | Scrub the canvas until clean |
| switches | Reset the fuse board | Flip switches to match the pattern |
| keypad | Print the question paper | Memorise and enter a 5-digit code |
| swipe | Scan your ID card | Swipe at the right speed |

Bots perform tasks by standing at the console for a believable time.

## 5. Bots

* **Navigation**: A* on the grid with path smoothing; same speed and collision as players.
* **Students**: pick nearby unfinished tasks, perform them, react to sabotage (fix lights, hold
  meltdown consoles), report ice blocks they see, remember who they saw where and when, and treat
  anyone seen freezing or venting as certain.
* **Impostors**: fake tasks, stalk isolated students, freeze only without witnesses, vent away,
  sabotage to split groups, sometimes self-report.
* **Meetings**: bots post short, specific lines (location claims, sightings, accusations, defences),
  read human chat for names plus suspicion words, and vote by a suspicion score with some noise.
  Impostor bots lie with plausible alibis and push suspicion onto others.

## 6. Architecture

```
src/lockdown/lk_maps.js   map specs + generator (pure)
src/lockdown/lk_sim.js    authoritative game simulation (pure, runs in browser or Node)
src/lockdown/lk_bots.js   bot brains (pure)
src/lockdown/lk_view.js   three.js arena: map meshes, vision mask, avatars, effects, camera
src/lockdown/lk_tasks.js  task minigames (DOM + canvas)
src/lockdown/lk_ui.js     lobby, HUD, minimap, meetings, splashes, sounds, input
src/lockdown/lockdown.css styles in the home screen's block style
lockdown.py               matchmaking + relay (quick match, party start, bot fill), used by server.py
test_lockdown.py          matchmaking and relay tests
dev/lockdown_sim.js       headless bot-vs-bot runs for balance and regressions
```

* **Authority**: the match host runs the simulation (solo: your own browser; online: the first player,
  chosen by the server). Others send movement and actions; the host sends a public snapshot 10 times
  a second plus private messages (your role, fellow impostors, your tasks). Movement is predicted
  locally for responsiveness. This is fine for the trusted-friends beta; a server-side simulation can
  replace it later without touching the view or UI.
* **Server**: new message types relay between match members, a quick-match queue that starts at
  4+ players or after 12 s with bots filling to 6, and party/custom starts with settings.
* **Integration**: when a match is active, the main loop renders the arena scene instead of the
  campus, campus input is suspended, and the HUD is replaced. Leaving returns you to where you were.
* **Entry points**: a Lockdown card at the top of the Games panel and a button in the Online panel's
  People page both open the Lockdown lobby (play with bots, quick match, start with your party).

## 7. Presentation

* Camera: perspective, about 62° down, follows the player with easing.
* Vision: a visibility polygon from the player (ray cast against walls and closed doors) is drawn
  into a mask texture; every map surface samples it, so unseen areas fall into darkness, and players
  and ice blocks outside it are hidden.
* Look: pixel-textured surfaces made in the shader, room-specific floors, voxel furniture.
* Animation: walk cycle, freeze burst with ice shards, impostor snap onto the victim, vent hop with
  lid flip, door slam, light flicker, meeting alarm splash, vote reveal, ejection scene, role reveal,
  victory and defeat screens.
* Sound: small Web Audio synth (alarm, freeze crack, vent clank, task chime, vote tick, footsteps).

## 8. Delivery phases

1. Plan (this file).
2. Maps + generator, verified by connectivity checks and a debug render.
3. Simulation + bots, verified by thousands of headless bot-only matches (every match must end, no
   stuck bots, balanced win rates).
4. Renderer.
5. UI and minigames.
6. Multiplayer server + client glue, verified with unit tests and two real browsers.
7. QA pass with screenshots at desktop and phone sizes, fixes, publish.

## 9. Status

Built and tested: all four maps, the full rules above, bots, renderer, every minigame, lobby, online
matchmaking with bot fill, solo play. 200 bot-only matches end without errors (about 46% student wins
at the defaults). Two real browsers were matched, moved, met and chatted through the Python server.

Later: E prompts at the building entrances on campus, host migration, a server-side simulation.

## 10. Risks

* **Host leaves**: the match ends for everyone with a message. Host migration is a later upgrade.
* **Trust**: the host can see hidden roles. Acceptable for friends; noted in START-HERE.md.
* **Performance**: one draw call per material group, instanced walls, mask updates at 30 Hz.
