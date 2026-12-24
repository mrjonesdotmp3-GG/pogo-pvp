# Handoff

Written December 23, 2026, at the end of a long build session, so a fresh session can pick up quickly. Read `CLAUDE.md` and `PLAN.md` first. `LOG.md` has the full story of each change.

## Where things stand

- **Live:** https://mrjonesdotmp3-gg.github.io/pogo-pvp/, added to the owner's iPhone home screen. Tested on the phone by the owner; he's happy with it.
- **Every plan step is built:** 1 to 9. The plan's checkboxes weren't ticked; `STATUS.md` tracks progress instead.
- **Nightly refresh:** runs daily at 9:17 UTC. The first runs, started by pushes, succeeded. The first scheduled run is due December 24, 2026; check it in the Actions tab.
- **Nothing is waiting on the owner.** The "Later" list in `PLAN.md` holds the remaining ideas.

## What's where

| File | What it does |
|---|---|
| `index.html` | The page. Three screens (`#iv-tab`, `#rank-tab`, `#events-tab`) and the bottom buttons |
| `style.css` | All styling. Colors are named variables at the top, with a dark mode set |
| `js/iv.js` | IV math only: CP, stats, the 4,096-spread table per Pokémon and league |
| `js/app.js` | Shared state, data loading, league tabs, IV check screen, pictures, saved settings |
| `js/rankings.js` | Rankings list and Pokémon pages, move counts, move timing, PvPoke links |
| `js/events.js` | Events and Raids, read live from ScrapedDuck |
| `sw.js` | Service worker: keeps PokeMiners pictures on the phone, nothing else |
| `manifest.webmanifest`, `icons/` | Home screen name and icon. `tools/icon.html` draws the icon |
| `tools/update_data.py` | Downloads, checks and trims PvPoke's data, saves history, finds picture names |
| `.github/workflows/update-data.yml` | The nightly job. Commits only `data/` |
| `data/` | Everything the job writes. `data/history/` must never be overwritten or deleted |

How the code works: one `state` object, and `draw()` rebuilds the current screen from it. Scripts load in the order iv.js, app.js, rankings.js, events.js. Top-level `let`/`const` aren't on `window`, so tests reach them with `iframe.contentWindow.eval(name)`.

## Decisions made this session

- **Team builder:** a link to PvPoke's team builder from each Pokémon page, not built in. Building one would mean copying PvPoke's battle engine. PvPoke's own "partner" suggestions come from that same team builder.
- **Events and raids:** read by the app straight from ScrapedDuck's files on GitHub (GitHub allows any site to read them). No copy is kept in the repo, and the nightly job isn't involved. Credit to Leek Duck and ScrapedDuck is in the footer.
- **Raid dates:** come from Leek Duck's "Raid Battles" events. 1-star and 3-star bosses have no dates there, so none are shown.
- **Shadow raids** are listed apart from the others.
- **Move counts:** 4 uses in a row on Pokémon pages. In the list, PvPoke's short form ("4", or "7-" when it varies), behind a switch that starts on and is remembered.
- **Marks:** in the list, `*` means Elite TM. On a Pokémon's page, `*` means a recommended move, and Elite TM has its own tag.
- **Stats:** yours, rank 1, and the top Attack spread, each at its best level, with CMP lines.
- **Move timing:** copies PvPoke's simulator rule (`ActionLogic.js`): throw when the opponent's fast move has 1 turn left (2 turns in some pairs). Skip when both moves are the same length, or yours is a whole multiple of theirs.
- **Pictures:** from PokeMiners on GitHub, by exact names the nightly job saves in `data/pokemon.json` (`pic`).
- **Look:** type color band, green/blue ranks and scores, appraisal-style IV bars, dark mode. The owner chose to skip a header.

## Link formats, read from PvPoke's code

- Battle: `https://pvpoke.com/battle/?cp=<cp>&p1=<id>-<level>-<atk>-<def>-<hp>-4-4-1-1`
- Team builder: `https://pvpoke.com/team-builder/<cup>/<cp>/<id>-<level>-<atk>-<def>-<hp>-m-<FAST>-<CHARGED>-<CHARGED>` (moves by ID)

## What didn't work, and the fixes

- **Headless Edge with `--virtual-time-budget` freezes** when a service worker is involved. Instead, run Edge in real time and have the test page POST its results to the test server, which writes them to a file.
- **A test page without `<meta charset="utf-8">`** garbles – and ✦, which makes checks fail for no real reason.
- **Edge writes times with a narrow space** (U+202F) before AM/PM. Tests that compare times must allow for it.
- **Test servers started with a relative script path** don't show "scratchpad" in their command line. To stop them, match on `serve.py` and the project path.
- **Picture names:** guessing from PvPoke IDs missed forms like `tauros_aqua` (picture `pm128.fPALDEA_AQUA`). Looking up the real file list fixed it.
- **Leek Duck's image server** doesn't allow other sites to read its pictures, so the service worker can't keep them.
- **There's no `gh` CLI.** GitHub's API is read without a key (fine for a public repo), so workflow runs can be watched but not started from here. Pushing a change to the script or workflow starts a run.

## Worth knowing

- GitHub turns off scheduled jobs after 60 days without activity in a public repo. It's unclear whether the bot's daily commits count. If the app's "updated" date goes stale, check the Actions tab first.
- To clear the pictures saved on the phone, change `pictures-1` in `sw.js`.
- The owner reviews `LOG.md` with Claude. He wants explanations, options with pros and cons, and a stop whenever he says he'll review first.
