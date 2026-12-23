# Build log

What changed, why, and what to look at. Newest first.

## December 23, 2026: IV check tab (step 3)

**What changed**

- `index.html` is the page, and `style.css` is how it looks.
- `js/iv.js` does the IV math. `js/app.js` runs the screen.

**Why it's done this way**

- The math is in its own file so it can be tested without opening the page.
- An IV rank comes from trying all 4,096 IV spreads. Each one gets the highest level that fits under the CP cap, then they're sorted by total stats.
- Cups are a drop-down instead of buttons, because 11 buttons filled a phone screen.

**Tested**

- The rank 1 spreads for Pawniard, Kingambit (Great and Ultra) and Azumarill match the values already confirmed.
- Every Pokémon loads without errors in Great League, Master League and Mountain Cup.
- Checked in a phone-sized browser, not on a real iPhone.

**Worth a look**

- How the IV bars feel under your thumb.
- "Not in PvPoke's list" shows when a Pokémon isn't in a cup's rankings. It may not be allowed there, or PvPoke may not rank it.

## December 23, 2026: Data script and cup history (step 2)

**What changed**

- `tools/update_data.py` downloads PvPoke's data, checks it and saves it in `data/`.
- 14 current leagues and cups were saved, plus 19 old cups from PvPoke's older files.

**Why it's done this way**

- If a check fails, the last good data stays, so a bad download can't break the app.
- History copies are never replaced, so past cups stay available even if PvPoke removes them.

**Tested**

- 135 rankings compared with PvPoke. Ranks, scores and moves all matched.
- Six old cup files were skipped because they use names PvPoke's current data doesn't have.
