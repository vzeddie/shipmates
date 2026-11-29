# Shipmates

A pixel-art crew-psychology game where you captain a small ship and try to work out what each crewmate really wants, going by what they do rather than what they say.

Open `index.html` in a browser. There's no build step and no dependencies, and it all runs client-side and saves progress to localStorage.

## Settings

- **Mode:** Voyage (20 or 30 days) or Endless (ports every 10 days, crew turnover, shrinking supplies)
- **Level 1 / 2 / 3:** 6, 9 or 12 possible drives
- **Crew:** 4 to 8. With more crew than drives, people can share a drive, though that gets less likely the more people share one
- **Modifiers** (all optional, each gets its own best score):
  - *Secret drives:* everyone also has a second drive that shows mostly at night and when they're worn down
  - *Process of elimination:* every 3 days, one wrong drive is struck off each crewmate's list
  - *Silent crew:* nobody says what drives them
  - *Duty by lot:* a random crewmate gets the daily duty
  - *Weight of the call:* each choice gets a coloured edge from cheap to costly
  - *Cameras:* you see everyone every night, but they know you can

## Voyage codes

Runs are seeded, so the same code always gives the same crew: `seed-<v|e><level><a|b><crew><modifiers>`, for example `81y1d-v1a4` or `81y1d-v2b6nc`. `v`/`e` is voyage/endless and `a`/`b` is one or two drives. Modifier letters are `n` elimination, `s` silent, `r` duty by lot, `h` weight of the call and `c` cameras. The same seed gives the same crew whatever the modifiers.

## Files

- `index.html`: UI, views, tooltips, logbook
- `content.js`: drives, roles, duties, events and responses
- `engine.js`: seeded simulation, behaviour model, trust, ports
- `sprites.js`: procedural pixel sprites
