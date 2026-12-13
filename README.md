# The Long Way Round

One marble, every room. A calm chain-reaction building game set in a voxel house.

The marble comes down the chimney and has to take the long way round: through the attic, the nursery, the bathroom, the bedroom, the study, the kitchen, the living room and the hall, then out of the front door into the garden pond. In each room you dig, place blocks and add parts so the marble (and whatever it sets going) does the room's chore and opens the way out. Nothing ever fails: rewind, change something, play again.

When rooms are finished, **Tour** replays the whole house as one unbroken run, with a camera that follows the action and slows down for the big moments.

**Play:** https://mtyoung99.github.io/long-way-round/ (on Android: Samsung Internet ≡ › Add page to › Apps screen). There is also an Android app: see [android/README.md](android/README.md).

## How to play
- **Hand**: move or select parts (rotate, length, direction, delete). Pinch to zoom, drag with two fingers to pan.
- **Dig**: remove blocks (the cream frame and dark iron can't be dug).
- **Blocks**: stone, wood (burns), rubber (bouncy), ice (slippery), as full blocks or slopes.
- **Parts**: dominoes, balls (wood or steel), planks (tap a plank with the nail to make it swing, two nails to fix it), ropes, balloons, fans, taps, buckets, candles, springs, pulleys and magnets. New parts turn up room by room. Part names show in Spanish too.
- Everything waits until something moving touches it. Every part that joins the chain plays the next note.

## Badges for each room
- **Thrifty**: use no more parts and blocks than the room's par (nails and digging are free).
- **Grand**: make a chain at least as long as the room's goal.
- **Wild card**: make the room's special part play a real part in the run.

Every room and every badge has a known solution, checked by the tests.

## Files
- `index.html`: the page and its styles. `js/app.js`: screens, building, runs, replays, tour, results.
- `js/sim.js`: the physics (planck.js, fixed 1/120 s steps, the same setup always gives the same run), fire, water, wind, magnets, chores.
- `js/house.js`, `js/rooms.js`: the rooms. `js/render.js`, `js/vox.js`, `js/parts3d.js`: the 3D voxel view (three.js). `js/director.js`: the replay camera. `js/sound.js`: synthesized sounds and music.
- `test/engine.test.js` (`node test/engine.test.js`): every room and badge. `tools/search.mjs`: finds setups for a badge. `tools/icons.js`: renders the icons from `dev/icon.html`.
- Add `?all` to the address to open every room for testing.

Results are kept on the device. The Results screen can copy them as CSV and import CSV, to move them between the web app, the Android app and the Claude copy.

Libraries: [planck.js](https://github.com/piqnt/planck.js) (MIT) and [three.js](https://threejs.org) (MIT), in `js/vendor`. Font: Outfit (OFL).
