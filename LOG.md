# Build log

What changed, why, and what to look at. Newest first.

## December 25, 2026: Rules for working from the Claude app

**What changed**

- `CLAUDE.md` has a new section, "Working from the Claude app". It says to start from the latest `main`, test in Chromium, and push finished work to `main`. The existing Edge testing note now says it's for the PC.

**Why**

- The owner now works from the Claude app as well as CMD, and wants the same rules in both. The testing notes only described the PC, so a new app session would have read steps that don't fit there.

**Tested** in Chromium with a simulated iPhone, to check that app sessions can test properly: all three screens open with no page errors, and the three known rank 1 spreads match. Event pictures couldn't be checked, because the app session's network blocks Leek Duck's image server.

No app code changed.

## December 25, 2026: Plan and status tidied

**What changed**

- `PLAN.md`: steps 3 to 9 are now ticked. They were built on December 23, but the boxes were never marked. Step 9 now says ★ for recommended moves, to match the December 24 change.
- `STATUS.md`: brought up to December 25. It now covers step 9, the December 24 fixes, the first two scheduled nightly runs and the new icons. The old "Next" list was finished, so it now holds only what's still open.
- `handoff.md`: no longer says the plan's boxes are unticked.

No app code changed, so there was nothing to test in the app. The facts were checked against this log, the handoff and the repository's history.

## December 25, 2026: Handoff updated

**What changed**

- `handoff.md` now covers everything since December 23: the ★ for recommended moves, the light-mode warning fix, the first two scheduled nightly runs (both worked, and the December 25 one saved new Holiday Cup history), the owner's new icons, and the problems hit while testing and pushing, with their fixes.

No app code changed.

## December 24, 2026: Cleanup rule

**What changed**

- `CLAUDE.md` has a new testing rule: stop the test server in its own step and check it's gone before deleting the test files. Earlier today a stop and a cleanup were in one command, the cleanup was blocked, so the stop never ran and the old server sat on the test port.
- Checked for leftovers: no stray files in the project, the scratchpad is empty, and no test servers or headless Edge windows are running.

No app code changed.

## December 24, 2026: Warning color in light mode

**What changed**

- Warnings like "too weak" are orange again in light mode. When dark mode was added, the light-mode line in `style.css` set the warning color to itself (`--warn: var(--warn)`). A color that points to itself is invalid, so the browser ignored it and used normal text color. It now uses the original dark orange, `#9A3412`. Dark mode was already right.

**Tested** in headless Edge with the phone set to light, then dark: warnings show `#9A3412` in light and `#FDBA74` in dark.

## December 24, 2026: A star for recommended moves

**What changed**

- On a Pokémon's page, PvPoke's recommended moves now get a gold ★ instead of a `*`. The rankings list uses `*` for Elite TM moves, like PvPoke does, so using `*` for two different things was confusing. The Elite TM tag on the page stays as it was.
- The star is a little darker gold in light mode, so it's readable on a white card, and brighter in dark mode. Screen readers read it as "recommended".

**Tested** in headless Edge on Medicham and Kingambit: 3 stars each (1 fast, 2 charged), no `*` left in move names, the note under the moves starts with ★, the Elite TM tag still shows, and no page errors. Not checked on the phone yet.

## December 23, 2026: Handoff and rule updates

**What changed**

- `handoff.md` sums up the project for a fresh session: what's built, where each piece lives, the decisions made, and what didn't work.
- `CLAUDE.md` has two new settled decisions (events from ScrapedDuck, team builder as a link to PvPoke) and a testing note: anything with a service worker must be tested in real time.

No app code changed.

## December 23, 2026: Faster pictures

**What changed**

- `sw.js` is a service worker: a small script the browser runs in the background, which can answer the app's requests itself. The first time a Pokémon picture loads, it keeps a copy on the phone. After that, the copy is used, so pictures show at once, even on a weak signal.
- The data script now looks up each Pokémon's exact picture name in PokeMiners' file list, like `pm26.fALOLA` for Alolan Raichu, and saves it in `data/pokemon.json`. The app no longer guesses, so there are no failed requests.
- Tauros's Paldean forms and Unown now have the right pictures. 1,626 of 1,755 Pokémon have one. The rest, like Mimikyu, Wishiwashi and Silvally, aren't in PokeMiners' collection.

**Why it's done this way**

- The rankings list was slower because each picture is 15 to 40 KB, about five times bigger than shown. GitHub also tells phones to check them again after 5 minutes, and form guesses that missed cost a second request.
- The service worker only handles PokeMiners pictures. The app's own files, the data and events always come from the network, so the app can't get stuck on an old version. That's the usual risk with service workers, and keeping it to pictures avoids it.
- Leek Duck's raid pictures aren't kept. Leek Duck's server doesn't let other sites read its pictures, so a saved copy couldn't be checked. There are only about 16.
- Saved pictures are never thrown away on their own. If PokeMiners ever replaces them, changing `pictures-1` in `sw.js` to `pictures-2` clears them.
- Looking up picture names uses GitHub's API, which limits anonymous requests. The nightly job now gives the script the key GitHub makes for each run (`GITHUB_TOKEN`), which allows many more. No key is stored in the repository. If the lookup fails, last night's names are kept.

**Tested**

- 12 service worker checks in headless Edge, all passed. The worker takes over the page, the pictures load by their exact names and are saved on the phone, the page gets the saved copy, and only pictures are saved.
- 40 random picture names checked against PokeMiners. All exist.
- Every Pokémon page in every league, every Pokémon on IV check, and the Events tab drew with no errors.
- The data script ran with no warnings and made no new history copies.
- Not tested: a real iPhone. The first visit there will still load pictures over the network, and later visits should be quicker.

## December 23, 2026: Stats with CMP, move counts in the list, move timing, and a fresher look

**What changed**

*IV check*
- The stats section now compares three builds, each at its highest level under the cap: yours, rank 1, and the spread with the most Attack ("Top Atk"). Rows: IVs, level, CP, Attack, Defense, HP and stat product. The Base and With IVs columns are gone.
- A CMP box under it says whether you win or lose CMP against rank 1 and against the top Attack spread, and by how much Attack.
- CMP (Charge Move Priority): when both Pokémon throw a charged move on the same turn, the one with higher Attack goes first. Equal Attack is a coin flip.

*Rankings*
- A "Move counts" switch above the list, on by default. The app remembers your choice on the phone. Counts are written PvPoke's way: "4" if every use takes 4 fast moves, "7-" if it changes, as in 7-6-7-6.
- On a Pokémon's page, `*` marks PvPoke's recommended moves in the Fast moves and Charged moves lists. The Elite TM tag stays as it was, and the list keeps `*` for Elite TM.
- New "Move timing" section, based on the fast move you've picked. For opponents whose fast moves take 1 to 5 turns, it says which of your fast moves to throw a charged move after, like "1st, 4th, 7th…", or "Any time". Each row lists common fast moves of that length in the league as examples.
- The Shadow checkbox is now an on/off switch, like Move counts.

*Look*
- Pokémon pictures in the list, on each Pokémon's page and in the IV check stats.
- A band in the Pokémon's main type color behind its name and picture.
- Colored ranks and scores: IV rank top 10 and PvP score 90+ are green, IV rank top 100 and score 80+ are blue.
- The IV bars are orange like the game's appraisal, and turn red at 15.
- Dark mode, which follows the phone's setting.
- Soft card shadows, and numbers that line up in columns.

**Why it's done this way**

- Move timing copies the rule in PvPoke's battle simulator code. Throw when the opponent's fast move has 1 turn left (2 turns for some pairs, such as 2 vs 4 turns, or when your move is 4+ turns). Don't bother when both moves are the same length, or yours is a whole multiple of theirs. The results match the timing charts players use, like 1st, 4th, 7th for a 2-turn move against a 3-turn move.
- Move counts in the list use the recommended fast move. The Recommended moveset line on the page still has no counts, as you asked earlier.
- Pictures come from PokeMiners, a GitHub project that copies the game's own images, the same way raids load pictures from Leek Duck. The app guesses the file from PvPoke's name (Alolan Raichu is `pm26.fALOLA`). If there's no such file, it uses the plain Pokémon. If there's no picture at all, as for Mimikyu, Cramorant and the newest Pokémon, it leaves a blank.
- The settings switch is saved with the phone browser's own storage. Nothing leaves the phone.
- Dark mode works by giving every color a name, like `--card`, with a light and a dark value. The phone's setting picks which set applies.

**Tested**

- 36 checks in headless Edge, all passed, with no page errors. They drew every Pokémon page in every league and every Pokémon on IV check.
- Move timing for 11 match-ups, worked out by hand from PvPoke's rule.
- Kingambit 0/15/13 in Great League matches rank 1 exactly. The top Attack spread is 15/1/0.
- Screenshots in light and dark mode.
- Not tested: a real iPhone, including how dark mode looks on it.

**Worth a look**

- The color cut-offs for ranks and scores.
- Whether the timing section explains itself well enough.
- Tauros's Paldean forms show plain Tauros, because the picture names don't match PvPoke's names.

## December 23, 2026: Nightly refresh (step 7)

**What changed**

- `.github/workflows/update-data.yml` is a GitHub Actions job. Every day at 9:17 UTC (4:17 AM Eastern in winter), it runs the data script on one of GitHub's computers and commits whatever changed in `data/`. GitHub Pages then serves the new data.

**How GitHub Actions works**

- A workflow is a list of steps in a file in `.github/workflows/`. GitHub reads it and runs the steps on a fresh Linux computer when the trigger happens. It's free for public repositories.
- This one has three triggers:
  1. The daily schedule.
  2. A "Run workflow" button you can press any time: Actions tab, then "Nightly data refresh".
  3. A test run whenever the workflow or the data script changes, so a change is tried right away.
- The commit comes from "github-actions[bot]", using a key GitHub creates for each run and throws away afterwards. No password or key is stored in the repository.

**Why it's done this way**

- If the script finds anything wrong, it stops before saving. The run then shows a red ✗ in the Actions tab, and the app keeps the last good data.
- Only `data/` is committed, as the rules require.
- `status.json` holds the time of the last run, so there's a commit every day even when PvPoke hasn't changed anything. That's also how the app's "updated" date stays current.
- Scheduled runs can start some minutes late when GitHub is busy. 9:17 avoids the start of the hour, when most scheduled jobs run.
- The GitHub-made `actions/checkout` step copies the repository onto that computer. It's part of GitHub, not something added to the app.

**Tested**

- The script ran as a dry run on this PC first, with no warnings.
- Pushing this file started a test run on GitHub. It succeeded in under a minute. The bot committed only `data/status.json`, since PvPoke hadn't changed anything that day. Pages redeployed on its own, and the live site showed the new update time.
- Not tested yet: a scheduled run. The first one is due December 24, 2026.

**Worth a look**

- If the "updated" date in the app's footer is more than a day or two old, check the Actions tab first. GitHub turns off scheduled jobs in a public repository after 60 days without activity. I'm not sure whether the job's own daily commits count as activity.

## December 23, 2026: Shadow raids apart, and raid dates

**What changed**

- Raids now come in two groups: "Raids", then "Shadow raids", each split by tier. Shadow bosses usually stay about a month while the others change weekly, so they're easier to read apart.
- A boss with a listed rotation shows when it leaves, like "Until Tue, Dec 29, 10:00 PM", and its next Raid Hour.
- A new "Coming up" list at the bottom shows upcoming raid rotations, Raid Hours and Raid Days with their dates. Each one links to Leek Duck.

**Why it's done this way**

- ScrapedDuck's raid list has no dates. The dates come from the "Raid Battles" events in its events list, matched to bosses by name. A shadow event lists "Dialga" for Shadow Dialga, so the match adds "Shadow" for those.
- 1-star and 3-star bosses have no event on Leek Duck, so they show no dates rather than a guess.

**Tested**

- 13 checks in headless Edge, all passed, with today's data. Lugia, Mega Glalie and Shadow Dialga show the right end dates, and a 1-star boss shows none.
- Not tested: a real iPhone.

## December 23, 2026: Events tab (step 8)

**What changed**

- A third button at the bottom: Events. It has a switch between Events and Raids, like Leek Duck's two pages.
- **Events:** "Happening now", with the soonest to end first, then "Coming up", with the soonest to start first. Each event shows its kind in color, its picture, its name and a countdown, like "Ends in 5d 3h". Tap an event for its details, such as Community Day bonuses, Spotlight Hour Pokémon, raid bosses and promo codes, plus a link to the full page on Leek Duck. Events that have ended are left out.
- **Raids:** the current bosses grouped by tier, each with its picture, types, shiny ✦, catch CP (normal and weather boosted) and boost weather. PvP ranks in Great, Ultra and Master are shown for the Pokémon you'd catch, and tapping a boss opens its Rankings page.
- The league tabs are hidden on Events, since events aren't for one league.
- The footer credits Leek Duck and ScrapedDuck.

**Why it's done this way**

- The data comes from ScrapedDuck, a free project that reads Leek Duck's pages and saves them as data files on GitHub. GitHub allows any site to read those files, so the app fetches them each time the tab opens. No nightly job is involved, and the data is never copied into this repository.
- If ScrapedDuck is down, the tab says so. The rest of the app doesn't depend on it.
- Leek Duck gives most times without a time zone, meaning local time, like in-game events. JavaScript reads those as local time, so they show right wherever you are.
- A raid boss's PvP rank is for what you'd catch. "Shadow Dialga" is caught as a shadow, "Mega Glalie" as a normal Glalie, and costumes like "Dedenne wearing Holiday Attire" count as the normal Pokémon. If a name can't be matched, the row shows no ranks rather than a guess.
- Pictures load from Leek Duck's servers, the same way ScrapedDuck's data links to them. They only load as you scroll to them.

**Tested**

- 25 checks in headless Edge, all passed, with no errors on the page. They used the live ScrapedDuck data.
- All 16 of today's raid bosses matched a Pokémon. Made-up names like "Alolan Vulpix", "Mega Charizard Y" and "Primal Kyogre" matched too.
- Countdowns and local versus UTC times were checked.
- Not tested: a real iPhone.

**Worth a look**

- Whether the colors for each kind of event help.
- Raid bosses PvPoke doesn't rank, like Wooloo, say so instead of showing ranks.

## December 23, 2026: Ready to go live (step 6)

**What changed**

- `icons/` holds the home screen icon: "IV" over three blue IV bars, on the app's dark ink color. `tools/icon.html` is how it was drawn, so it can be changed and remade.
- `manifest.webmanifest` tells phones the app's name, icon and colors, and that it opens full screen like an app, with no browser bars.
- `index.html` links the icon and manifest. iPhone also reads a few of its own `apple-` tags for the same things.
- `.nojekyll` is an empty file that tells GitHub Pages to serve the files as they are. Without it, Pages runs a tool called Jekyll that skips some files and slows each update.

**Why it's done this way**

- The icon was drawn as a small web page and turned into a picture with a headless Edge screenshot, so nothing new had to be installed.
- Every path in the app is relative, like `data/pokemon.json` rather than `/data/pokemon.json`. GitHub Pages serves the app from a `/pogo-pvp/` folder, so a path starting with `/` would break.

**Tested**

- The app loads from a local server, and the icon and manifest files are served.
- The live site at https://mrjonesdotmp3-gg.github.io/pogo-pvp/ loads its data in headless Edge.
- Not tested yet: adding it to an iPhone home screen.

**How to add it to your iPhone**

Open the live address in Safari, tap Share, then "Add to Home Screen".

## December 23, 2026: Rankings page tweaks and team builder link

**What changed**

- "Best moves" is now "Recommended moveset": just the three move names, with no move counts.
- The "needs an Elite TM or an event" sentences are gone. The Elite TM and No TM tags in the move lists already show it.
- Move counts now cover the first 4 charged moves in a row, like 5-5-5-5.
- PvPoke's six category scores are shown under the moveset: Lead, Closer, Switch, Charger, Attacker and Consistency. The data script now keeps them.
- New button: "Find teammates in PvPoke's team builder". It opens PvPoke's team builder with this Pokémon, your IVs and the recommended moves filled in. PvPoke runs its battles there right away and shows threats and suggested teammates.
- "Back to all rankings" now puts the selected Pokémon in the middle of the screen. If it's below #100, the whole list is shown so it can be.

**Why it's done this way**

- PvPoke works out its recommended partners by simulating battles in your browser. Our saved data can't do that without copying PvPoke's battle engine, so the app links to PvPoke's team builder (option C).
- The team builder link format comes from PvPoke's own code. Moves are sent by name, like LOW_KICK, rather than by position in a list, so the link still works if PvPoke adds a move.
- Past cups only saved the overall score, so their pages show no category scores.
- The data script was run again to add the category scores. No new history copies were made, because the rankings themselves hadn't changed.

**Tested**

- 17 checks in headless Edge, all passed, with no errors on the page. Every Pokémon page in every current and past league was drawn.
- Move count math checked by hand: 4 energy per fast move into a 35-energy move gives 9-9-9-8.
- Team builder links match the known IV values: Kingambit 0/15/13 in Great League gives level 15.5, and 0/15/10 in Ultra League gives level 26.
- A Kingambit team builder link was opened on pvpoke.com. It loaded Kingambit with Low Kick, Kowtow Cleave and Iron Head and showed its threats.
- Not tested: a real iPhone.

**Worth a look**

- Whether the six category scores are worth the space.
- The wording of the team builder button.

## December 23, 2026: Linking the tabs (step 5)

**What changed**

- Tapping a Pokémon in Rankings opens its page and also selects it for IV check.
- With a Pokémon selected on IV check, the Rankings button opens straight onto its page. With none selected, it opens the full list.
- "Back to all rankings" shows the list and keeps the selection. The selected Pokémon is highlighted in the list.
- "Clear" on IV check removes the Pokémon and keeps the IVs, so Rankings opens on the list again.
- On a Pokémon's page, "Check IVs" is now a button that goes to IV check, like the mockup.
- A new "Battle it in PvPoke's simulator" button opens PvPoke in a new tab, with the Pokémon filled in at your IVs and the level that fits the league.
- The Shadow checkbox now changes the IV check selection too.

**Why it's done this way**

- The battle link copies how PvPoke writes its own links. Claude read this in PvPoke's source code, not from memory: `p1=kingambit-15.5-0-15-13-4-4-1-1` is the Pokémon, level, the three IVs, then PvPoke's defaults (4-4 means no attack or defense boosts; PvPoke adds 4 so the link has no minus signs. 1-1 means it baits shields selectively, and its move timing is on).
- If the Pokémon is too weak for the league, the link leaves the IVs out and PvPoke picks its own.
- The cup isn't put in the link. PvPoke's single battles only pick a league, and adding the cup made no visible difference.
- The Rankings button only jumps to the selected Pokémon's page when you come from IV check. Tapping it while already on Rankings does nothing, so it never pulls you off the list.

**Tested**

- Headless Edge at iPhone width: 33 checks, all passed, with no errors in the page. These cover the linking plus the earlier checks again (all 17,146 pages, list order, move counts, shadow checkbox).
- Battle links match the known values in `CLAUDE.md`: Kingambit Great 0/15/13 at level 15.5, Kingambit Ultra 0/15/10 at level 26, and Pawniard Great 2/15/15 at level 50.
- Opened a battle link on pvpoke.com in headless Edge. PvPoke filled in Quagsire (Shadow) at 1,489 CP with its recommended moves, the same CP IV check gives.
- Not tested on a real iPhone. Only one battle link was opened on PvPoke itself; the rest were checked against the format.

**Worth a look**

- Whether "Back to all rankings" should also clear the selection. Right now it keeps it, like the mockup.
- The battle button's wording and its place, right under Check IVs.

## December 23, 2026: Shadow checkbox and full move counts (step 4, after review)

**What changed**

- A Pokémon's page has a "Shadow" checkbox when PvPoke has both forms. Ticking it switches to the shadow form.
- Damage on a shadow form includes the ×1.2 shadow attack bonus, on top of the ×1.2 bonus for moves that match the Pokémon's type.
- Move counts now show three uses in a row, like "7-6-6", and they also show next to the best moves.

**Why it's done this way**

- PvPoke ranks shadow and normal forms separately, so the checkbox switches between the two and doesn't just change the damage. The rank, score and best moves stay right for the form you're looking at.
- In "7-6-6", the 1st Stone Edge takes 7 fast moves. Energy left over carries into the 2nd and 3rd uses, so those can take fewer. Energy stops at 100, as in the game.

**Tested**

- Headless Edge at iPhone width: 100 checks, all passed. That's the 92 from before plus 8 new ones.
- Every charged move's counts on Kingambit's page matched a separate calculation in the test.
- Quagsire: ticking Shadow opens Quagsire (Shadow) at its real rank (#4), and Mud Shot damage goes from 3.6 to 4.3 (3 × 1.2 × 1.2). Unticking goes back. Melmetal, which has no shadow form, has no checkbox.
- Not tested on a real iPhone.

## December 23, 2026: Rankings tab (step 4)

**What changed**

- Two buttons at the bottom of the screen switch between IV check and Rankings, like the mockup.
- `js/rankings.js` is the Rankings screen: PvPoke's list for the chosen league with a search box, and a page for each Pokémon.
- A Pokémon's page shows its PvP rank and score, best moves, every fast and charged move, Elite TM and "No TM" labels, move counts, who it beats and loses to, and your own IV rank for your current IVs.
- Past cups are in the Cups drop-down, under "Past cups", with the date each was saved.
- `js/app.js` now loads the rankings for both screens, so each league's file is downloaded once.

**Why it's done this way**

- Rankings has its own file, like the IV math, so each file stays about one thing.
- The list shows the top 100, with "Show all" below. Great League has 1,157 Pokémon, and drawing them all on every keystroke would be slow on a phone. A search always looks through the whole list.
- A rank is the Pokémon's place in PvPoke's full list, so searching doesn't renumber it.
- Damage includes the 1.2× bonus when a move matches the Pokémon's type, as the mockup did. A note on the page says so. The shadow attack bonus is not included.
- Move counts are energy needed ÷ energy per fast move, rounded up. That is the first charged move's count, and later ones can come a move sooner from leftover energy.
- Past cups were saved without wins and losses, so their pages say so instead of leaving a gap.

**Left for step 5 (linking)**

- Tapping a Pokémon opens its page but doesn't yet pick it on IV check, and IV check doesn't yet open Rankings on its page.
- The IV line on the page isn't a button yet, and there's no battle simulator button yet.
- "Back to all rankings" is already there, because a page needs a way back.

**Tested**

- In headless Microsoft Edge at iPhone width, with a test page kept outside the project: 92 checks, all passed, with no errors in the page.
- Every row of the Great League list matched the data file: order, name and score.
- All 33 leagues and cups loaded, 14 current and 19 past, and every Pokémon page in each opened without a problem: 17,146 pages.
- Kingambit's page: rank, best moves, move lists, move counts and wins and losses matched the data. Tapping another fast move updates the counts.
- A Pokémon missing from a list shows "–" and says it isn't in PvPoke's rankings.
- IV check still works, also with a past cup picked.
- Not tested on a real iPhone, and the rankings weren't compared with pvpoke.com again (that was done for the data in step 2).

**Worth a look**

- Whether 100 rows before "Show all" feels right.
- The layout of the move tables on your phone, since the columns are tight at iPhone width.
- Damage with the type bonus: keep it, or show the move's plain power like PvPoke's move list?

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
