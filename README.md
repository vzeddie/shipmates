# Shipmates

A pixel-art crew-psychology game where you captain a small ship and try to work out what each crewmate really wants, going by what they do rather than what they say.

Open `index.html` in a browser. There's no build step and no dependencies, and it all runs client-side and saves progress to localStorage.

## Settings

- **Mode:** Voyage (20 or 30 days) or Endless (ports every 10 days, crew turnover, shrinking supplies)
- **Level 1 / 2 / 3:** 6, 9 or 12 possible drives
- **Depth 1 / 2:** one drive per person, or a main drive plus a secret one that shows mostly at night and when someone is worn down
- **Crew:** 4 to 8. With more crew than drives, people can share a drive (rare, and rarer the more share it)

## Voyage codes

Runs are seeded, so the same code always gives the same crew: `seed-<v|e><level><a|b><crew>`, for example `81y1d-v1a4`. `v`/`e` is voyage/endless, `a`/`b` is depth 1/2.

## Files

- `index.html`: UI, views, tooltips, logbook
- `content.js`: drives, roles, duties, events and responses
- `engine.js`: seeded simulation, behaviour model, trust, ports
- `sprites.js`: procedural pixel sprites
