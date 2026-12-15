# Roadmap: finishing NITA After Hours

Goal: turn a great demo into a game NIT Agartala students open every day, for months. Read [HANDOVER.md](../HANDOVER.md)
first for what exists. Each phase lists what to build, where it hooks into the code, and how you know it is done.
Phases are in priority order; 0 and 1 are needed before any public launch.

## Why people would come back (the design in one page)

Students return to a game when four loops are running at once. Every feature below feeds at least one.

| Loop | Time scale | The hook | Built from |
|---|---|---|---|
| **Session** | minutes | "One more match." Short sports rounds, Lockdown rounds, quick quests, instant rematch | Sports, Lockdown, daily quests |
| **Daily** | 1 day | Something new and small every day: 3 daily quests, a daily venue challenge, the 21:00 IST event, tree lighting at midnight | Quests, events, tree |
| **Weekly / season** | weeks | Department and hostel rivalry, a free season track with cosmetics, a weekly build contest, a weekend cup | Seasons, house cup, contests |
| **Social** | always | Friends are online, someone challenged you, your department is losing, your build got votes, your note got reactions | Presence, notifications, chat, tree |

The single strongest hook this game has is that it is **their real campus**. Lean into identity everywhere: department, hostel,
batch year, real buildings, real fests, inside jokes. Rivalry between departments and hostels is free motivation.

Keep hooks healthy, because a student game that feels manipulative gets dropped and talked about: no paid loot boxes or pay-to-win,
streaks forgive a missed day, no penalties for logging off, quiet hours for notifications, and a visible "you've played 2 hours" nudge.
None of that weakens retention; it is what keeps players from burning out.

## Phase 0: a launchable foundation (about 1–2 weeks)

Nothing else matters if the link does not work.

1. **Permanent hosting.**
   - A small Linux VPS (1 vCPU / 1 GB is plenty for hundreds of players: one Python process measured 48 clients at 15 ms median),
     or a platform that keeps one long-lived process with WebSockets (Fly.io, Railway, Render paid tier). Avoid serverless.
   - Caddy in front for HTTPS and WebSocket upgrades on `/live`, `/tree`, `/campus` (and new paths below). A short domain.
   - `systemd` unit with `Restart=always`, `NITA_TREE_DB` (and the new player DB) on a persistent disk, nightly SQLite backups
     with the backup API, copied off the box.
   - Optionally serve `site/` from a CDN (Cloudflare Pages) and only the sockets from the VPS; the explore and solo modes then
     survive a server outage.
   - Done when: the URL works from mobile data and college Wi-Fi with the host PC off, and a restart loses nothing stored.
2. **Persistent identity, without accounts friction.**
   - On first visit generate a random device key (the Tree already does this; reuse it), store a player row server-side:
     `players(id, key_hash, name, dept, hall, batch, created, last_seen, xp, coins, cosmetics json, settings json)`.
   - Recovery code (8 words) shown once, so a student can move to a new phone. Later, optional college-email OTP for a
     verified badge and to stop impersonation (needs an email sender: owner decision).
   - New `players.py` (SQLite, same patterns as `tree.py`) and a `/me` socket or HTTP JSON endpoints in `server.py`.
   - Rejoining a room restores the same player instead of a fresh guest (`Room` hello carries the key).
   - Done when: closing the tab and coming back next day keeps your name, look, level and friends.
3. **Moderation that scales past friends.**
   - Chat: per-player mute and block (client-side hide + server-side drop), report button on any line, a word filter list
     (Hindi, Bengali, Kokborok and English slurs; keep the list in a data file), auto-mute after N reports from distinct keys.
   - Admin CLI like `tree.py`: `python players.py ban <id>`, `mute <id> 24h`, `reports`.
   - Room host can kick. Rate limits stay.
   - Done when: one abusive player can be silenced in under a minute without restarting the server.
4. **Server-validated results** for anything that feeds a leaderboard. Live sports are already server-turned; for score games,
   cap scores by game (`LIMIT` already exists), check duration against `G.t`, and keep public boards to server-run matches.
5. **Phone pass**: test on a cheap Android (2–3 GB RAM). Target 30 fps in Explore, first playable frame under 8 s on 4G.
   Consider binary tiles with brotli on the real host (base64 adds a third) and a lower default view distance on phones.
6. **Self-hosted metrics, no third parties** (CLAUDE.md rule 7): count sessions, session length, D1/D7/D30 return rate,
   which modes are played, where new players drop off in the first 5 minutes. Store aggregate counters in SQLite keyed by
   day; no names, no IPs. A `python players.py stats` report. You cannot improve retention you do not measure.

## Phase 1: the progression spine (about 2–3 weeks)

One profile that everything feeds. This is the single biggest retention change.

1. **XP and levels.** Every activity awards XP through one server function, so it cannot be forged from the client:
   live match win/loss, score-game results (validated), Lockdown rounds and wins, Survival milestones (first iron, first night
   survived, nether... whatever exists), tree notes and reactions received, daily quests, exploring.
   Level curve that gives a level every ~20 minutes early, slowing to ~2 hours by level 30. Level badge on the nameplate.
2. **Coins and a cosmetics shop (earned, never bought).** Jerseys, hair, hats, department scarves, glow trails, snowball skins,
   emotes, ornament styles on the tree, nameplate colours, celebration animations. Cosmetics are visible to others in rooms,
   which is what makes them worth earning. `mkPlayer` and the club avatar code already take jersey and hair; extend the
   appearance object and send it in `hello`.
3. **Daily quests (3 per day, reset 05:00 IST) and weekly quests (5).** Drawn from a pool so they vary:
   "Win 2 badminton rallies on Normal", "Visit the Central Library", "Hang a note on the tree", "Survive a night",
   "Score 3 penalties in a row", "Play Lockdown with 2 friends". Rerolling one per day is free.
   Data-driven: `data/quests.json` with type, target, reward; the server checks progress from events it already sees and
   from `nitaEvents` `game:result` sent up.
4. **Achievements (60+)** across all modes, some secret. Each one is a reason to try a mode you skipped.
5. **Campus Passport**: a stamp for every named place in `world.json` (departments, hostels, gates, canteens). Walking into a
   place stamps it. Completing a set (all hostels, all departments) gives a title. This gives Explore a purpose.
6. **Login calendar**: a reward for each day you play in a 7-day loop, with a bigger one on day 7. One free "freeze" per week so a
   missed day does not reset it.
7. **Profile card**: level, department, hall, best scores, badges, favourite sport. Tap a player to see theirs. Shareable image
   (render to canvas) with the share link, for WhatsApp and Instagram stories. That brings in new players.
- Done when: a new player levels up within the first 10 minutes and always has three visible next goals on screen.

## Phase 2: shared Survival and Creative worlds (about 3–5 weeks)

The main ask for an "open world". Build it in steps that each ship on their own.

1. **Shared Creative first** (no mobs, no damage: much simpler).
   - A world belongs to a room (CAMPUS gets the official shared world; private codes get their own).
   - Server keeps an edit log per world: `edits(world, x, y, z, block, by, at)` in SQLite, compacted per chunk into
     `chunk_diffs(world, cx, cz, blob)`. On join, the client receives diffs for chunks as it loads tiles (Survival's
     `sv_world.js` already applies local edits on top of base tiles; feed it server diffs instead of IndexedDB).
   - Clients send `place` / `break` with a sequence number; the server validates (reach distance from the last known position,
     protected areas, rate limit per player) and broadcasts. Optimistic local apply, roll back on reject.
   - Player positions reuse `/live` `move`; render with the existing avatars.
   - Build plots: claim a plot (e.g. 16x16) with your name; only you and people you add can edit it. Stops griefing.
2. **Shared Survival.**
   - Inventories, health and hunger per player, stored server-side on the player row.
   - Mobs: start with the room host's browser simulating mobs and broadcasting state (as Lockdown does), with host migration on
     leave. Move to a server-side tick later if cheating or host load becomes a problem.
   - Containers and furnaces are world state on the server. Drops are server objects with an owner for a few seconds.
   - PvP off by default; a room setting to turn it on. Night raids where the whole server defends a hostel are a great event.
3. **Weekly build contest**: a theme every Monday ("your dream canteen", "fest stage"), build on a contest plot, vote Thursday to
   Sunday from the gallery (teleport to each build), winners get a trophy cosmetic and their build stays on the official map.
- Done when: 10 players build in CAMPUS for an hour with no desync, and a reload shows every edit.

## Phase 3: live events and seasons (ongoing, start alongside phase 2)

Events make people open the game at a specific time, which is when it feels alive.

- **After Hours at 21:00 IST nightly**: a 20-minute event rotating by weekday: Snowball war (dept vs dept), Lockdown
  marathon, King of the court (winner stays on in badminton), Treasure drop (glowing crates fall around campus), Night
  raid (Survival). Announce on the title screen and in campus chat 10 minutes before. Double XP during it.
- **Weekend cup**: auto-bracket tournament from sign-ups (the 4-player cup code generalises to 8/16), results on a public board.
- **House cup (season standings)**: department and hostel points accumulate per season (6–8 weeks) instead of resetting
  weekly in memory. Live leaderboard at Knowledge Park and on the title screen. End of season: banners on the winning
  department's building, a season badge for everyone who contributed.
- **Free season track**: 30 tiers of cosmetics earned by season XP. New theme each season, tied to the academic calendar:
  freshers' welcome, mid-sem crunch (night library event), college fest week, monsoon, Durga Puja lights, Christmas (exists),
  results day. Seasonal campus decoration uses the same layer pattern as the Christmas layer (`sp_xmas.js`).
- **Limited-time modes** that rotate: Lockdown variants (two impostors and no meetings, hide-in-library), snow king of the hill,
  cricket super over, relay races across campus, parkour time trials on rooftops.
- Event scheduling lives in `data/events.json` read by the server, so new events need no client release.

## Phase 4: social glue (about 2 weeks)

- **Friends list** (persistent, by player id): add from the people list or a profile card; see who is online and in which mode;
  join their room or teleport (with their acceptance, which already exists as visit requests).
- **Crews**: small groups (up to 12) with a tag, a crew chat channel and crew totals. Usually forms around a hostel wing or a class.
- **Invites that reward both sides**: an invite link carries your id; when the friend reaches level 3, both get a cosmetic.
  Most growth for a campus game comes from this.
- **Notifications** (opt-in, Web Push through a service worker; needs VAPID keys on the server, no third party beyond the
  browser's push service): "X challenged you", "the 21:00 event starts in 10 minutes", "your build got 10 votes",
  "your note got reactions". Quiet hours 23:00–08:00 IST by default. Make the site an installable PWA (manifest + service worker
  that caches the page and tiles, which also makes loading much faster on return visits).
- **Spectating and replays**: watch live matches (exists under Matches); add a "highlights" clip for a cup final.
- **Emote wheel** and more emotes (earned).
- Done when: the average session includes interacting with at least one other player.

## Phase 5: more to do in the world (ongoing content)

- **Campus life story**: short quest chapters with NPC students at real places: freshers' week scavenger hunt, finding a lost ID
  card across campus, the night before an exam in the library, setting up the fest stage. Each chapter 10–15 minutes, released
  weekly. Dialogue boxes reuse the HUD; NPCs reuse the existing campus people.
- **Collectibles**: 100 hidden items (old exam papers, lost umbrellas, golden bricks) with hints; finding all in a building
  gives a badge.
- **New activities** at real venues: 5-a-side football (live), chess and carrom in hostel common rooms and the library
  (turn-based: easiest live games to add, reuse the match/turn system), kabaddi, cycling time trials, e-rickshaw rides on a
  route, a canteen cooking minigame.
- **Interiors**: open up and detail the most-visited buildings (hostel rooms that players can decorate, the library, canteens).
  A personal hostel room is a strong reason to return.
- **Audio**: ambient campus sound by area and time of day, a light music track per mode, crowd noise at venues.

## Phase 6: polish that keeps new players (do alongside everything)

- **First 3 minutes**: most players decide here. A 60-second guided intro (walk, look, enter a venue, win an easy rally, see the
  XP bar fill, see a daily quest). Skip button for returning players.
- **Title screen as a hub**: shows who is online, the next event countdown, your daily quests, the house cup table.
- Loading: start Explore with the nearest tiles first (already lazy) and show the hub while tiles stream.
- Accessibility: key remapping, colour-blind safe meters, reduced motion, text size.
- Settings and progress sync through the player row.
- Error reporting to the server (`/log`, sampled, no personal data) so crashes on players' phones are visible.

## Order of work, at a glance

| Week | Work |
|---|---|
| 1–2 | Phase 0: hosting, identity, moderation, metrics, phone pass |
| 3–5 | Phase 1: XP, coins, cosmetics, quests, passport, profile card. Start 21:00 events (phase 3) |
| 6–10 | Phase 2: shared Creative, then shared Survival. Build contest. Friends list and invites (phase 4) |
| 11+ | Seasons, PWA and push, story chapters, new activities, interiors |

## Targets for "finished" (1.0)

- Hosted permanently on its own domain, HTTPS, backups, restart-safe.
- Persistent players with recovery; moderation tools usable by two student admins.
- Progression, quests, achievements, cosmetics live; every mode feeds them.
- Shared Creative and Survival in CAMPUS.
- A nightly event and a season running from data files.
- 30 fps on a mid-range Android; first frame under 8 s on 4G.
- Retention, measured by the self-hosted counters: D1 above 40%, D7 above 20%, average session above 15 minutes.

## Owner decisions needed

1. Hosting budget and who holds the server and domain.
2. Whether to verify players with college email (needs an email sender and a privacy note).
3. Who moderates, and the content policy for chat and the tree.
4. Whether any third-party service is allowed (push is through browsers; everything else here is self-hosted).
5. Official partnership with student bodies or clubs for events and fest tie-ins.
