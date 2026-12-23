# PokeRank IV

A personal Pokémon GO PvP web app, built for its owner's own use. Two linked tabs: an IV checker and a PvPoke-style rankings browser. The approved plan is in `PLAN.md`. Read it before starting any work.

## How to work with the owner

These rules come first. They override speed and convenience.

1. **Plan together before doing.** Explain what you want to do and why, then wait for a clear yes.
2. **Ask before changing anything.** Never create, edit, move or delete a file without approval. This includes files outside this project.
3. **Ask before running anything.** Say what a command does in plain words before asking to run it.
4. **Reading is always fine.** Explore the project freely and point out errors or improvements without being asked. Still ask before fixing them.
5. **One step at a time.** Finish the current step in `PLAN.md`, show the result, and wait for a go-ahead before the next one. If the owner says he wants to review first, stop there.
6. **Never commit or push without asking.** Say what is in the commit first.

One yes covers the thing that was described, not whatever comes after it.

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

## Checking the work

- Check IV ranks against PvPoke's published rank 1 spreads before calling them right. Known good values at level cap 50:
  - Pawniard, Great League: 2/15/15, level 50, 1,496 CP
  - Kingambit, Great League: 0/15/13, level 15.5, 1,499 CP
  - Kingambit, Ultra League: 0/15/10, level 26, 2,499 CP
- Say plainly what was tested and what was not.
