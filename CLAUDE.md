# PokeRank IV

A personal Pokémon GO PvP web app, built for its owner's own use. Two linked tabs: an IV checker and a PvPoke-style rankings browser. The approved plan is in `PLAN.md`. Read it before starting any work.

## How to work with the owner

**This project is in build mode.** The owner approved the plan and wants progress while he is away from his PC. This applies to pogo-pvp only. His other projects still follow "plan first, ask before anything".

**Go ahead without asking, as long as it is in `PLAN.md`:**

- Create and edit files inside this project
- Run the app locally and test it
- Commit and push finished, tested work to this repository
- Move on to the next step in the plan

**Stop and ask first:**

- Anything not in `PLAN.md`, or a decision the owner hasn't made
- Changing a settled decision
- Deleting files or saved data
- Force-pushing or rewriting the repository's history
- Adding a package, service or account, or anything that costs money
- Changing GitHub settings
- Touching anything outside this project
- Changing these rules

If the owner says he wants to review first, or to pause, stop there until he says to go on.

**Before every push:**

1. Test the change. Never push something known to be broken, because a push goes straight to the live app.
2. Check that the commit holds no passwords, keys or personal information. The repository is public.
3. Add an entry to `LOG.md`.

**`LOG.md` is how the owner keeps learning.** For each push, write in plain words what changed, why it was done that way, what was tested and what wasn't, and anything he should look at. He goes through it with Claude when he is back at his PC.

## How to explain things

- The owner wants to learn as he goes. Explain new tools and ideas the first time they come up, in plain language.
- For a decision, compare the options with pros and cons, recommend one, and say why the others are weaker.
- Keep answers between a one-liner and a full walkthrough.
- Prefer the simple solution. Understanding matters more than speed.

## Technical rules

- Plain HTML, CSS and JavaScript. No framework, no build step, and no added packages without discussing it first.
- The data script is Python, using only what comes with Python (nothing extra to install).
- Hosted on GitHub Pages. The repository is public, so never commit passwords, keys, tokens or personal information.
- Built for an iPhone screen first, opened from the home screen.
- Keep data and code separate. The nightly job may only change files in `data/`.
- PvPoke's data is the source for stats, moves and rankings. Never invent or guess a value. If something is missing, show that it is missing.
- If a data download fails or looks wrong, keep the last good data.
- Never overwrite or delete saved cup history in `data/history/`.
- Keep PvPoke's license notice (`licenses/PVPOKE-LICENSE.txt`) and the credit in the app.

## Settled decisions

Do not reopen these unless the owner asks or something makes one unworkable.

- One league shows at a time. Great League is the default.
- IV ranks assume a level cap of 50, and every evolution gets its own rank.
- "Too weak" means the Pokémon can't reach 80% of the CP cap. Master League has no cap, so it uses 2,500 CP.
- The selected Pokémon, IVs and league carry over between the two tabs.
- The app opens with no Pokémon selected.
- Every cup PvPoke lists is included, and the list is read from its data, not typed in by hand.
- Events and raids come from ScrapedDuck, read by the app directly.
- The team builder is a link to PvPoke's, not built in.

## Checking the work

- Check IV ranks against PvPoke's published rank 1 spreads before calling them right. Known good values at level cap 50:
  - Pawniard, Great League: 2/15/15, level 50, 1,496 CP
  - Kingambit, Great League: 0/15/13, level 15.5, 1,499 CP
  - Kingambit, Ultra League: 0/15/10, level 26, 2,499 CP
- Say plainly what was tested and what was not.
- Testing on the owner's PC: there's no Node, so test in headless Edge with a test page kept in the scratchpad, not in the project, and delete it afterward.
- Anything with a service worker or real waiting must be tested in real time. Edge's virtual-time testing freezes on it.
- After testing, stop the test server in its own step and check it's gone before cleaning up the test files.

## Working from the Claude app

The owner also works from the Claude app, where Claude runs on a cloud computer instead of his PC. Every rule above still applies. These are the differences:

- Start from the latest `main`, because the PC or the nightly job may have added to it.
- Test in the Chromium browser that's already installed, using Playwright (a tool that controls a browser from a script). Keep test files in the scratchpad.
- Push finished, tested work to `main`, even if the session starts on its own branch. The owner approved this on December 25, 2026. If a push is turned down, get the latest `main` and try again. Never force-push.
- Chats don't carry over between the PC and the app. `LOG.md` and `handoff.md` do, so keep them current.
