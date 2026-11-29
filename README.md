# Shipmates

A pixel-art crew-psychology game where you captain a small ship and try to work out what each crewmate really wants, going by what they do rather than what they say.

Open `index.html` in a browser. There's no build step and no dependencies, and it all runs client-side and saves progress to localStorage.

## Download one file

Every push to `main` builds `shipmates.html`, a single file with the scripts and fonts inlined, so it runs offline from anywhere. The newest build is always at
[github.com/vzeddie/shipmates/releases/latest/download/shipmates.html](https://github.com/vzeddie/shipmates/releases/latest/download/shipmates.html), and each run also keeps it as a workflow artifact. To build it yourself, run `node build.js` (Node 18 or newer) and take `dist/shipmates.html`. Add `--no-fonts` to skip the font download.

## Settings

- **Mode:** Voyage (20 or 30 days) or Endless (ports every 10 days, crew turnover, shrinking supplies)
- **Level 1 / 2 / 3:** 6, 9 or 12 possible drives
- **Crew:** 4 to 8. With more crew than drives, people can share a drive, though that gets less likely the more people share one
- **Modifiers** (all optional, each gets its own best score):
  - *Secret drives:* everyone also has a second drive that shows mostly at night and when they're worn down
  - *Process of elimination:* every 3 days, one wrong drive is struck off each crewmate's list
  - *Silent crew:* nobody says what drives them
  - *Duty by lot:* a random crewmate gets the daily duty, and the same goes for any job an event needs someone for (otherwise you pick who goes)
  - *Weight of the call:* each choice gets a coloured edge from cheap to costly
  - *Cameras:* you see everyone every night, but they know you can
  - *Stakes rise:* the heavier your decision, the less people can keep up an act, so hard calls show you more
  - *Fog:* one crewmate each morning is lost in the fog and you see nothing of their day
  - *Rumours:* crewmates sometimes pass on something about someone else, and some of it is false (switched off by Silent crew)
  - *Loyalty:* people notice who you favour, and the favourite gets bolder about who they are
  - *Mutiny clock:* once enough of the crew has stopped trusting you a countdown starts, and if it runs out the run ends (replaces the port mutiny check)
  - *No logbook:* no records to look back on until the run is over
  - *Show the specialist:* names each duty and stars whoever fits it best. Without it you only get a description of the work and judge from everyone's job title

## Voyage codes

Runs are seeded, so the same code always gives the same crew: `seed-<v|e><level><a|b><crew><modifiers>`, for example `81y1d-v1a4` or `81y1d-v2b6nc`. `v`/`e` is voyage/endless and `a`/`b` is one or two drives. Modifier letters are `n` elimination, `s` silent, `r` duty by lot, `h` weight of the call, `c` cameras, `x` stakes, `f` fog, `u` rumours, `l` loyalty, `m` mutiny clock, `o` no logbook and `p` show the specialist. The same seed gives the same crew whatever the modifiers.

## Files

- `index.html`: UI, views, tooltips, logbook
- `content.js`: drives, roles, duties, events and responses
- `engine.js`: seeded simulation, behaviour model, trust, ports
- `sprites.js`: procedural pixel sprites
- `build.js`: bundles everything into one HTML file (no dependencies)
- `.github/workflows/build.yml`: runs the build on every push to main
