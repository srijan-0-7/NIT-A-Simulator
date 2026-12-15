# Playtest checklist

## Checked during development

- [x] Rebuild and parse the inline JavaScript.
- [x] Load the title screen in Edge and inspect the rendered campus.
- [x] Join a real room in Edge and launch solo badminton.
- [x] Connect a separate WebSocket player, accept a badminton challenge and compare displayed score with server events.
- [x] Reject out-of-turn hits, award a point on a missed return and end a seven-point game.
- [x] Verify four-player rotation, withdrawal, semifinals and final pairing.
- [x] Check party delivery, isolation from another room and lower-is-better swim times.
- [x] Serve and decompress 64 tiles, checking each expected voxel count.

## Required before a wider student rollout

- [ ] Test the actual external tunnel with a second network and verify WebSocket upgrades.
- [ ] Play all modes to completion on keyboard and touch. Compare both players' scores.
- [ ] Check chrome, edge, firefox and mobile Safari at portrait, landscape and small-screen sizes.
- [ ] Test 24 clients, slow networks, 150–300 ms delay, background tabs and abrupt disconnects.
- [ ] Measure median and 95th percentile frame times on the target devices while flying, touring and in crowded matches. Target 16.7 ms at 60 Hz. Watch memory over repeated teleports.
- [ ] Check indoor occlusion, nighttime contrast, silhouettes, unloaded boundaries and tile retry after network loss.
- [ ] Check screen reader labels, reduced motion, chat focus and text contrast on mobile.
- [ ] Add identity, moderation, anti-abuse measures and persistent standings before a public competitive season.
