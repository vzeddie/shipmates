# Shipmates

A pixel-art crew-psychology game where you captain a small ship and try to work out what each crewmate really wants, going by what they do rather than what they say.

Play it at <https://vzeddie.github.io/shipmates/>: every push to `main` updates it (needs Settings → Pages → Source set to *GitHub Actions* once). Or open `index.html` in a browser. There's no build step and no dependencies, and it all runs client-side and saves progress to localStorage.

## Download one file

Every push to `main` builds `shipmates.html`, a single file with the scripts and fonts inlined, so it runs offline from anywhere. The newest build is always at
[github.com/vzeddie/shipmates/releases/latest/download/shipmates.html](https://github.com/vzeddie/shipmates/releases/latest/download/shipmates.html), and each run also keeps it as a workflow artifact. Every build is also kept as its own release, versioned `v1.1`, `v1.2` and so on: each push to `main` keeps the major version and adds one to the minor. To start a new major version, run the *Build single-file game* workflow by hand from the Actions tab and choose `major` (`v1.7` becomes `v2.1`). To build it yourself, run `node build.js` (Node 18 or newer) and take `dist/shipmates.html`. Add `--no-fonts` to skip the font download.

The *About* section at the bottom of the settings screen shows the version and commit the build was made from. `build.js` stamps them from the `SHIPMATES_VERSION` and `GITHUB_SHA` environment variables (a plain `index.html` says it's a development copy). Both the build and Pages workflows pass the version, so the live site and the release agree.

### Android

Each release also has `shipmates.apk`, the same file in a bare WebView with no permissions. The newest is at
[github.com/vzeddie/shipmates/releases/latest/download/shipmates.apk](https://github.com/vzeddie/shipmates/releases/latest/download/shipmates.apk). Allow installs from your browser or file manager when Android asks. It's built after the HTML releases go out, by `android/build-apk.sh`, which calls the SDK's build tools directly (no Gradle): `bash android/build-apk.sh dist/shipmates.html dev dist/shipmates.apk` with `ANDROID_HOME` set and a JDK installed.

Unless the repository has a signing key, each build is signed with a different throwaway key, so you have to uninstall the old version (and lose its saves) before installing a new one. To keep one key, add two repository secrets: `ANDROID_KEYSTORE_BASE64` (a keystore, base64-encoded) and `ANDROID_KEYSTORE_PASSWORD` (its password, also used for the key). For example:

```sh
keytool -genkeypair -keystore release.jks -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Shipmates
base64 -w0 release.jks   # paste as ANDROID_KEYSTORE_BASE64
```

Keep `release.jks` somewhere safe: an APK signed with a different key can't update one that's installed.

## Tutorial

The first time you open the game it starts a scripted 10-day voyage (Level 1, four crew, Easy stores, no modifiers) with a coach panel on every day. It covers what a day is, how to pick who does a job, how to watch someone at night (and why watching the same person twice in a row backfires), how to name drives in the crew notes, and, in teal notes beside each report section and each action, what that piece of information might say about someone. You still make every choice; the coach only suggests. The crew and the order of events are fixed (`TUT_PLAN` in `engine.js`, seed `t142`) and a bit more forgiving: extra stores and slightly warmer crew. Reading 3 of 4 drives right is a win. In a simulation, a reader who watched only four nights in total got at least 3 of 4 right in all 40 random playthroughs; it's a model, not a human test.

*Skip tutorial* is on every tutorial screen. Finishing or skipping it saves a flag in localStorage (`shipmates-v3-tutorial`), as does starting any other voyage, and anyone who already has a saved voyage never sees it. *Play the tutorial* on the settings screen runs it again. A tutorial left half done resumes on the next visit. It has no voyage code and no best score.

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

## Daily events

The daily pool includes routine shipboard decisions, welcome breaks, and setbacks. The event draw is seeded. Each eligible event has a relative weight, so an event weighted 0.5 is half as likely as one weighted 1 on the same draw. The game avoids events seen in the last five days when alternatives are available. Crew grievances can interrupt the draw, and the tutorial follows its own fixed schedule.

Some choices have a second scene two to five days later. For example, a crewmate you credit by name can ask to lead a repair. Each follow-up can happen once per voyage. If it needs a particular crewmate, it waits until they’re on their feet and expires if they leave or the window closes. Crew grievances still take priority.

Saved voyages keep the event pool they started with so their recorded choices still replay correctly. Starting a new voyage with an older code keeps the same crew and drives and uses the latest event pool.

## The crew among themselves

Everyone aboard has a hidden opinion of everyone else and a hidden level of trust in you, and both change what they do.

- **Trust in you.** It starts somewhere between wary and warm, and moves with every call you make. People who trust you stop performing so much in front of you (so they're easier to read), go the extra mile on jobs, stick up for you when others grumble, and tell you in private what they saw at night. Someone who trusts you enough may own up to whether what they told you about themselves was true, and someone who trusts you completely may tell you what really drives them. People who don't trust you guard themselves, look after their own interests, do sloppy work, and below a point may refuse a job outright. They grumble to their friends, and discontent spreads along friendships, so a well-liked malcontent is dangerous. When a third of the crew has lost faith, they send someone to your hatch, and how you answer lands hardest on the ones who sent them. The spokesperson is usually whoever cares most about standing or fairness.
- **Strength.** Worn-down people (2 or below) get short-tempered and pick at people, think about the stores at night, fall ill and get hurt more often, can't manage the extra work of their trade, and do worse work.
- **Crewmates' opinions of each other.** People warm to those who share their values and who are kind to them, and cool on those who grab more than their share, pick on someone they care about, or get singled out for favours. Friends look after each other in public and at night. Bad blood boils over into quarrels, especially when people are worn down: a peacemaker might step in, and someone with a grudge might stoke it. The *Around the ship* part of each report shows what you happen to see of this, and the end screen says who each person was close to and who they couldn't stand.
- **Witnesses.** You aren't the only one awake. Whoever is up and about may see somebody pilfer the stores, eat someone's portion, slip their supper to a friend, or (with malicious intents) signal from a porthole or come out of your cabin. What a crewmate tells you in private is always true, but they keep quiet about friends, a grudge-holder is quick to tell on their target, and people who don't trust you tell you nothing.
- **Trades.** Each role has its own late-night work. The cook's bread makes the next day's rations go further, the medic looks in on whoever is weakest, the engineer, navigator and pilot win back a little food, the quartermaster's recount and the deckhand's rounds catch people at the stores, and the signals officer may hear a signal sent from inside the ship. With the cook laid up, meals are grim.
- **Events that come from the crew.** Fever and injuries tend to land on the worn-out. A fight breaks out between people who can't stand each other, credit goes to whoever actually did the work, and an accusation usually comes from someone who saw something. *Bad blood* asks what to do about two crewmates at each other's throats, and *Something's gone missing* shows you who the crew is quick to blame.

## Language and large text

At the top of the settings screen, *Language · 语言* switches between English and Simplified Chinese (中文). The page reloads in the new language, keeps the settings you'd picked, and a saved voyage replays in it, so its logbook and crew notes change language too. *Large text*, beside the felt look, makes the whole page bigger. Like the look, both are saved in your browser, aren't part of the voyage code and change nothing about the game.

The Chinese lives in `zh.js`, keyed by the English text exactly as it is written in `content.js`, `engine.js` and `index.html`. Anything without a key stays in English, so when you add or reword text, add or update its key there too. In `index.html`, wrap new text in `tr('...')`, or in `` T`...${x}...` `` when it has values in it (its key writes them `{0}`, `{1}`...); in `engine.js` use `tx('...')` or `txf('...{x}...', {x})`. A translation must keep every `{placeholder}`, and `node build.js` fails if one in the game content goes missing.

## Looks

*Felt and enamel pins* (at the bottom of the modifiers on the settings screen) is a look and not a rule. The ship becomes a felt scene with stitched seams, the crew and the cat become enamel pins with a dark metal edge, a glint, and gold, silver or rose gold detail at the neck and belt, and the panels and buttons are stitched and rounded. It changes nothing about the game: it isn't in the voyage code, it has no best score of its own, and you can switch it on or off at any time from the menu. It's saved in your browser and not with the run.

Whichever look you use, the crew now hop. Each one has their own rhythm, now and then they do a quick double hop, someone worn out hops lower, and whoever you pick to watch or send gets a hop straight away. With *reduce motion* set in your system settings, nothing moves.

## Voyage codes

Runs are seeded, so the same code always gives the same crew: `seed-<v|e><level><a|b><crew><stores><modifiers>`, for example `81y1d-v1a4` or `81y1d-v2b6knc`. The stores letter is blank for Easy, then `d` Medium, `k` Hard and `z` Impossible. `v`/`e` is voyage/endless and `a`/`b` is one or two drives. Modifier letters are `n` elimination, `s` silent, `r` duty by lot, `h` weight of the call, `c` cameras, `x` stakes, `f` fog, `u` rumours, `l` loyalty, `m` mutiny clock, `o` no logbook, `p` show the specialist, `w` saboteur and `y` pirate. The same seed gives the same crew whatever the modifiers. The look isn't part of the code.

## Files

- `index.html`: UI, views, tooltips, logbook, the scene, and the felt look's styles
- `content.js`: drives, roles, events (including the pool of jobs) and responses
- `engine.js`: seeded simulation, behaviour model, trust, ports
- `zh.js`: the Simplified Chinese text, and the `tr()` the engine and page use to look it up
- `sprites.js`: procedural sprites (pixel art and enamel pins, the cat included), and the crew's hop
- `build.js`: bundles everything into one HTML file (no dependencies)
- `.github/workflows/build.yml`: runs the build on every push to main
