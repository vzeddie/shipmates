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
- **Stores:** Easy, Medium, Hard or Impossible. It sets how much food you start with and how much each port restocks, and nothing about the crew. In the observer sim, a careful player ends a voyage with about 15 stores left on Easy, about 8 on Medium and about 4 on Hard. On Impossible they end with about 1 or 2, and most runs hit an empty shelf at some point.
- **Who does what:** there's no daily chore. Instead, some events involve one person, and you pick who. A job (a pool that includes ones nobody aboard is trained for) goes to whoever you send, and somebody adept at the trade does it better. A favour or a burden (the warm bunk, the extra portion, whose cabin goes cold) goes to whoever you choose. If the response you pick names nobody, nobody is picked.
- **Modifiers** (all optional, each gets its own best score):
  - *Secret drives:* everyone also has a second drive that shows mostly at night and when they're worn down
  - *Process of elimination:* every 3 days, one wrong drive is struck off each crewmate's list
  - *Silent crew:* nobody says what drives them
  - *Picked by lot:* a random crewmate does every job and gets every favour or burden, instead of the one you choose
  - *Weight of the call:* each choice gets a coloured edge from cheap to costly
  - *Cameras:* you see everyone every night, but they know you can
  - *Stakes rise:* the heavier your decision, the less people can keep up an act, so hard calls show you more
  - *Fog:* one crewmate each morning is lost in the fog and you see nothing of their day
  - *Rumours:* crewmates sometimes pass on something about someone else, and some of it is false (switched off by Silent crew)
  - *Loyalty:* people notice who you favour, and the favourite gets bolder about who they are
  - *Mutiny clock:* once enough of the crew has stopped trusting you a countdown starts, and if it runs out the run ends (replaces the port mutiny check)
  - *No logbook:* no records to look back on until the run is over
  - *Show the specialist:* names each job and stars whoever fits it best. Without it you only get a description of the work and judge from everyone's job title
  - *Malicious intents* (a folded-away group on the settings screen, for players who know the ropes). Each one gives a crewmate a secret job on top of their drive. You can name your suspect in the crew notes, and the end screen lists everything they did:
    - *Saboteur:* on some nights they get into your things instead of doing what they normally would. They might change one of your reads, wipe a day of your captain's log, or rewrite an old night in the logbook so that it looks like someone else did it. If you happen to be watching them that night you catch them and nothing changes, and a read that has changed without your remembering it shows up in the logbook as a clue. Neither persona cares whether you watched them the night before, whatever the crew notes say
    - *Pirate:* on some nights they signal a raiding dreadnought, and each signal that goes unseen brings it closer. After three to five it comes alongside and takes part of the stores. If you catch them signalling, the count starts over, so it pays to rotate who you watch. On other nights they may act shifty, loitering at the comms panel or keeping an eye on the navigator, but other crewmates do the same things now and then for their own reasons, so it is never proof

## Looks

*Felt and enamel pins* (at the bottom of the modifiers on the settings screen) is a look and not a rule. The ship becomes a felt scene with stitched seams, the crew and the cat become enamel pins with a dark metal edge, a glint, and gold, silver or rose gold detail at the neck and belt, and the panels and buttons are stitched and rounded. It changes nothing about the game: it isn't in the voyage code, it has no best score of its own, and you can switch it on or off at any time from the menu. It's saved in your browser and not with the run.

Whichever look you use, the crew now hop. Each one has their own rhythm, now and then they do a quick double hop, someone worn out hops lower, and whoever you pick to watch or send gets a hop straight away. With *reduce motion* set in your system settings, nothing moves.

## Voyage codes

Runs are seeded, so the same code always gives the same crew: `seed-<v|e><level><a|b><crew><stores><modifiers>`, for example `81y1d-v1a4` or `81y1d-v2b6knc`. The stores letter is blank for Easy, then `d` Medium, `k` Hard and `z` Impossible. `v`/`e` is voyage/endless and `a`/`b` is one or two drives. Modifier letters are `n` elimination, `s` silent, `r` duty by lot, `h` weight of the call, `c` cameras, `x` stakes, `f` fog, `u` rumours, `l` loyalty, `m` mutiny clock, `o` no logbook, `p` show the specialist, `w` saboteur and `y` pirate. The same seed gives the same crew whatever the modifiers. The look isn't part of the code.

## Files

- `index.html`: UI, views, tooltips, logbook, the scene, and the felt look's styles
- `content.js`: drives, roles, events (including the pool of jobs) and responses
- `engine.js`: seeded simulation, behaviour model, trust, ports
- `sprites.js`: procedural sprites (pixel art and enamel pins, the cat included), and the crew's hop
- `build.js`: bundles everything into one HTML file (no dependencies)
- `.github/workflows/build.yml`: runs the build on every push to main
