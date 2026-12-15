# Winter update: Lights Out, Snow Park, Tree of NITA fixes

> Lights Out (section 3) was removed on 16 December 2026. The Snow Park and the tree fixes remain.

## 1. Tree of NITA fixes

**Problems found**
* Ornaments were only drawn while the Christmas layer (Festive) was switched on, so a new message
  looked like it never reached the tree for anyone with Festive off.
* The tree holds 72 ornaments (4 faces × 18). Older messages were only reachable through the list's
  paging; nothing on the tree itself cycled through them.
* A writer could post without saying who they are or where they are from.

**Changes**
* The tree and its ornaments are always drawn near Knowledge Park, Festive or not.
* Writing requires an explicit choice: *my name* (with a name) or *anonymous*, plus a branch
  (CSE, ECE, EE, EIE, ME, CE, ChE, BT, PE, Physics, Chemistry, Mathematics, MBA, Faculty/Staff, Alumni,
  Other). Snowflakes stay anonymous. The server stores the branch (new column, migrated in place) and
  rejects posts without it. Each ornament shows "Name · Branch" or "Anonymous · Branch".
* A new message animates onto the tree for everyone at once (server push already exists).
* When more than 72 messages exist, the tree keeps rotating: while nobody is reading, it spins slowly
  and every 30 seconds swaps in the next 72 messages, looping through the whole year. The list keeps
  Newer / Older paging, so every old message stays readable, and so does the yearly archive.

## 2. Snow Park (Knowledge Park)

* A 42-block circle around the tree becomes the Snow Park: snow on the ground, three snowmen, two snow
  forts and a sign. Everything joins fog and distance culling like other decor.
* Inside the park, anyone throws snowballs with **T** (or the snowball button on phones). Unlimited.
  Works in solo exploring, in online rooms and during Lights Out.
* Snowballs fly with gravity, burst on blocks, snowmen and players. Hitting a snowman wobbles it.
  Hitting a player splats snow on their screen and shows who threw it. A small counter tracks hits.
* Online: each throw is relayed to the room so everyone sees it; the thrower's client decides hits and
  the server forwards the hit to the target. Rate-limited to 4 throws per second.

## 3. Lights Out: hide and seek at night

**Rules**
* Play area: central campus, a 160-block circle around Knowledge Park, the Library, CSE and the
  Auditorium. Walking only, no flying. Leaving the area pushes you back.
* Night is forced and name tags are hidden.
* One seeker per four players (at least one). Hiders get 45 seconds to hide; seekers see a countdown
  on a black screen and cannot move.
* Seekers carry a torch: their own view is narrowed to a lit cone, and others see a beam and a bright
  spot where they point.
* A seeker tags a hider within 3 blocks with **E**. Tagged hiders become seekers.
* Every 30 seconds every hider gives off a brief sparkle visible to all.
* Seekers win when every hider is tagged; hiders win if anyone is still hidden after 5 minutes.

**Modes**
* *Online*: from the Games panel or Online panel, Join Lights Out. The round starts with everyone who
  joined in the room once 4 have joined, or 15 seconds after the first with at least 2.
  The server owns roles, timers, tags and sparkles (it already receives every player's position).
* *Solo practice*: you are the seeker; 6 students hide around campus. Same torch, sparkles and timer.
  Works on static hosts.

## 4. Build

| Piece | Files |
| --- | --- |
| Tree | `tree.py` (branch column, validation), `src/tree.js`, `src/tree.html`, `src/tree.css`, `test_tree.py` |
| Snow Park | `src/snow.js` (decor, physics, sync), server message types in `server.py` |
| Lights Out | `lightsout.py` (rounds), `src/lightsout.js` (client, HUD, torch, solo), `test_lightsout.py` |
| Integration | `build/club.py` (frame hooks, CSS/HTML), Games and Online panel entries |

## 5. Verification

* Unit tests for tree validation and migration, Lights Out rounds (start rules, tags, sparkles, wins,
  leaving) and snowball relay.
* Browser runs: post a message and see it on the tree with Festive off; snowball hits on a snowman
  and between two real browsers; a solo Lights Out round to the end; an online round with two browsers.

## 6. Status

Built and tested. Server tests: 24 pass (tree, Lights Out, Lockdown, online). In two real browsers:
messages posted with Festive off appear on the tree with name or Anonymous and branch; snowballs were
relayed and hit the other player; an online Lights Out round ran from the hide countdown to a tag and the
result screen; solo practice was played to the end.

Notes from building it:
* People in Lights Out get their own material for the round, so the time-of-day tint cannot undo the
  darkness, and the torch can light them individually.
* A player who is tagged joins the seekers and shares their win.

## 7. Fixes after review

* The tree works on the hosted page: with no Python server, it reads and writes messages in the page's
  shared document store (signed-in people with access can post; reactions and reports stay server-only).
  Before, the panel waited on "Joining the tree…" forever there.
* Removed the automatic camera spin, which turned the camera to diagonal angles where the near clipping
  plane cut through the tree. Pages of older messages still cycle every 30 seconds.
* Restored the original list and counter; name and branch show on each note's own page. The new
  sign-as and branch fields use the panel's own button style.
* Snow is now patchy ground cover of varying depth, rounded drifts and caps on hedges, walls and
  benches, instead of a flat white sheet.
* Snowballs fly anywhere on campus (not only in the park), with a flatter arc, and hit other players,
  the campus student figures and the snowmen.
