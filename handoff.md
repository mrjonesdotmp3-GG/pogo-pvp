# Handoff

Updated December 25, 2026, so a fresh session can pick up quickly. Read `CLAUDE.md` and `PLAN.md` first. `LOG.md` has the full story of each change, newest first.

## Where things stand

- **Live:** https://mrjonesdotmp3-gg.github.io/pogo-pvp/, added to the owner's iPhone home screen. The owner has tested it on the phone and is happy with it.
- **Every plan step is built:** 1 to 9. The plan's checkboxes weren't ticked; `STATUS.md` tracks progress instead.
- **Nightly refresh works on its own.** It runs daily at 9:17 UTC (GitHub usually starts it 30 to 45 minutes late). The first two scheduled runs, December 24 and 25, both succeeded. The December 25 run saved new cup history (`data/history/holiday-1500/`), so history saving works too.
- **Nothing is unfinished.** No work is half done and nothing is waiting on the owner. The only open ideas are the "Later" list in `PLAN.md` (version 2 cup comparison, no-signal mode, and "maybe" items). Each needs the owner's go-ahead before starting.
- **Not yet checked on the phone:** the ★ for recommended moves and the light-mode warning color, both from December 24. Both passed in headless Edge.

## What's where

| File | What it does |
|---|---|
| `index.html` | The page. Three screens (`#iv-tab`, `#rank-tab`, `#events-tab`) and the bottom buttons |
| `style.css` | All styling. Colors are named variables at the top, with a dark mode set below them |
| `js/iv.js` | IV math only: CP, stats, the 4,096-spread table per Pokémon and league |
| `js/app.js` | Shared state, data loading, league tabs, IV check screen, pictures, saved settings |
| `js/rankings.js` | Rankings list and Pokémon pages, move counts, move timing, PvPoke links |
| `js/events.js` | Events and Raids, read live from ScrapedDuck |
| `sw.js` | Service worker: keeps PokeMiners pictures on the phone, nothing else |
| `manifest.webmanifest`, `icons/` | Home screen name and icon. The owner replaced the icons on December 25 with his own; `tools/icon.html` drew the old ones and no longer matches |
| `tools/update_data.py` | Downloads, checks and trims PvPoke's data, saves history, finds picture names |
| `.github/workflows/update-data.yml` | The nightly job. Commits only `data/` |
| `data/` | Everything the job writes. `data/history/` must never be overwritten or deleted |

How the code works: one `state` object, and `draw()` rebuilds the current screen from it. Scripts load in the order iv.js, app.js, rankings.js, events.js. Top-level `let`/`const` aren't on `window`, so tests reach them with `iframe.contentWindow.eval(name)`. Functions declared with `function` are on `window`, like `pickScreen` and `openPage`.

## Decisions made

- **Team builder:** a link to PvPoke's team builder from each Pokémon page, not built in. Building one would mean copying PvPoke's battle engine. PvPoke's own "partner" suggestions come from that same team builder.
- **Events and raids:** read by the app straight from ScrapedDuck's files on GitHub (GitHub allows any site to read them). No copy is kept in the repo, and the nightly job isn't involved. Credit to Leek Duck and ScrapedDuck is in the footer.
- **Raid dates:** come from Leek Duck's "Raid Battles" events. 1-star and 3-star bosses have no dates there, so none are shown.
- **Shadow raids** are listed apart from the others, because they usually run a month while others rotate weekly.
- **Move counts:** 4 uses in a row on Pokémon pages. In the list, PvPoke's short form ("4", or "7-" when it varies), behind a switch that starts on and is remembered.
- **Marks:** in the rankings list, `*` means Elite TM, as on PvPoke. On a Pokémon's page, a gold ★ means a PvPoke recommended move, and Elite TM has its own tag. (Changed from `*` on December 24: using `*` for two things was confusing.)
- **Stats:** yours, rank 1, and the top Attack spread, each at its best level, with CMP lines (higher Attack moves first; equal is a coin flip).
- **Move timing:** copies PvPoke's simulator rule (`ActionLogic.js`): throw when the opponent's fast move has 1 turn left (2 turns in some pairs). "Any time" when both moves are the same length, or yours is a whole multiple of theirs.
- **Pictures:** from PokeMiners on GitHub, by exact names the nightly job saves in `data/pokemon.json` (`pic`).
- **Look:** type color band, green/blue ranks and scores, appraisal-style IV bars, dark mode. The owner chose to skip a header.

## Link formats, read from PvPoke's code

- Battle: `https://pvpoke.com/battle/?cp=<cp>&p1=<id>-<level>-<atk>-<def>-<hp>-4-4-1-1`
- Team builder: `https://pvpoke.com/team-builder/<cup>/<cp>/<id>-<level>-<atk>-<def>-<hp>-m-<FAST>-<CHARGED>-<CHARGED>` (moves by ID)

## Problems we hit, and the fixes

**Testing**

- **Headless Edge with `--virtual-time-budget` or `--dump-dom` freezes or quits early** when a service worker or real waiting (like a `fetch` after load) is involved. Instead, run Edge in real time (`--remote-debugging-port=0` keeps it open) and have the test page POST its results to the test server, which writes them to a file. Wait for the file.
- **Light and dark mode** can be tested with `--blink-settings=preferredColorScheme=1` (light) or `=0` (dark).
- **A test page without `<meta charset="utf-8">`** garbles –, ✦ and ★, which makes checks fail for no real reason.
- **Edge writes times with a narrow space** (U+202F) before AM/PM. Tests that compare times must allow for it.
- **Stopping test servers:** servers started with a relative script path don't show "scratchpad" in their command line, so match on `serve.py` and the project path. Stop them in their own step: on December 24 a stop and a cleanup were in one command, the cleanup was blocked, the stop never ran, and the old server held the port so the next test got no results. `CLAUDE.md` now has a rule for this.
- **Deleting the scratchpad with a wildcard** (`Remove-Item ...\scratchpad\*`) is blocked as a protected path. Delete the named files instead (`rm -rf serve.py test.html ...` from inside it).

**App**

- **A CSS color that points to itself** (`--warn: var(--warn)`) is invalid, and the browser quietly ignores it. That made light-mode warnings plain text until December 24. When adding color variables, give the light set real values.
- **Picture names:** guessing from PvPoke IDs missed forms like `tauros_aqua` (picture `pm128.fPALDEA_AQUA`). Looking up the real file list fixed it.
- **Leek Duck's image server** doesn't allow other sites to read its pictures, so the service worker can't keep them.

**GitHub**

- **Pushes get turned down when the nightly bot committed first.** Check what it changed (`git log HEAD..origin/main`, it should only be `data/`), then `git pull --rebase` and push. Never force-push.
- **There's no `gh` CLI and no Node.** GitHub's API is read without a key (fine for a public repo), so workflow runs can be watched but not started from here. Pushing a change to the script or workflow starts a run.

## Worth knowing

- GitHub turns off scheduled jobs after 60 days without activity in a public repo. It's unclear whether the bot's daily commits count. If the app's "updated" date goes stale, check the Actions tab first.
- To clear the pictures saved on the phone, change `pictures-1` in `sw.js`.
- After a change, the phone may show the old version until the app is closed and reopened.
- The owner reviews `LOG.md` with Claude. He wants explanations, options with pros and cons, and a full stop whenever he says he'll review first.
- No Claude memory notes were saved for this project. Everything worth keeping is in this file, `CLAUDE.md` and `LOG.md`.
