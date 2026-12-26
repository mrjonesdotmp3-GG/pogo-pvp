# Build plan

Approved by the owner on December 23, 2026. PokeRank IV is a working name.

## What version 1 does

**IV check**

- Search for a Pokémon, with IVs if you like ("azu 0 15 14")
- IV bars, typed numbers and plus/minus buttons
- IV rank for every evolution, with the level to stop at and the CP for the chosen league
- Typing, base stats, stats with IVs, and stats at that level
- The top 10 IV spreads, expandable to 25, with your own pinned at the top

**Rankings**

- PvPoke's full ranking for Great, Ultra, Master and every cup, with search
- Past cups, opened in the same list and marked with their date
- A page for each Pokémon: PvP rank and score, the six category scores, recommended moveset, all fast and charged moves, Elite TM flags, move counts for 4 uses in a row, key wins and losses, and your own IV rank
- A button that opens PvPoke's battle simulator with the Pokémon filled in
- A button that opens PvPoke's team builder with the Pokémon filled in, for teammates and threats

**How the tabs link**

- With no Pokémon selected, Rankings shows the full list
- With one selected, Rankings opens on its page, with "Back to all rankings" at the top
- Tapping a Pokémon in the list selects it for IV check too
- "Clear" removes the Pokémon and keeps the IVs

The mockup is the reference for layout and flow.

## How the data works

1. Each night, GitHub Actions downloads PvPoke's data files.
2. A script trims them to what the app needs.
3. The script checks the result. If anything looks wrong, the last good data stays.
4. When a cup's rankings change, a dated, trimmed copy is saved to `data/history/`.
5. GitHub Pages serves the update. The app shows the date its data was last updated.

GitHub turns off scheduled jobs in a public repository after 60 days without activity. If the date in the app goes stale, check that first.

## Steps

The project is in build mode: steps can follow one another without waiting, as set out in `CLAUDE.md`. Each step is tested and written up in `LOG.md` for the owner to review.

- [x] **1. Set up:** repository, rules file, plan, PvPoke's license notice
- [x] **2. Data:** the download and trim script, run by hand, saving cup history. PvPoke's project does still hold some past cups; filling them in is a small addition to the script.
- [x] **3. IV check:** the first tab, for every Pokémon
- [x] **4. Rankings:** the list, Pokémon pages, every cup and past cups
- [x] **5. Linking:** shared selection, back and clear buttons, battle button
- [x] **6. Go live:** GitHub Pages and the iPhone home screen icon
- [x] **7. Nightly refresh:** the scheduled job, tested by hand first
- [x] **8. Events:** a new tab with a switch between Events and Raids, like Leek Duck's two pages. The data comes from ScrapedDuck, read by the app directly (approved December 23, 2026), so it doesn't need step 7.
- [x] **9. Polish, approved December 23, 2026:** stats compared with rank 1 and the top Attack spread, with CMP; move counts switch in the list; ★ on recommended moves (first built as `*`, changed December 24); move timing; pictures; type band, colored ranks and scores, appraisal-style IV bars, dark mode; pictures kept on the phone by a service worker, with exact picture names from the nightly data

## Later

- **Version 2:** comparing two versions of a cup.
- **Team builder:** decided December 23, 2026: link to PvPoke's team builder from each Pokémon's page, rather than build one. Building one in the app would mean copying PvPoke's battle engine.
- **Later:** no-signal mode
- **Maybe:** built-in battle simulator, battle tracking, video review
