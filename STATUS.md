# PokeRank IV: status

Last updated: December 23, 2026

**What it is:** a personal Pokémon GO PvP web app with an IV checker and PvPoke-style rankings. PokeRank IV is a working name.

## Where it stands

- Plan approved December 23, 2026. See `PLAN.md`.
- Mockup finished: https://claude.ai/artifact/C2qCqUDobjxZcuGsHioNtj
- Step 1 done: the public repository is on GitHub.
- Step 2 done: `tools/update_data.py` ran on December 23, 2026 and saved 14 leagues and cups with no warnings. Spot checks against PvPoke matched. Cup history starts that day.
- Old cups added from PvPoke's older files on December 23, 2026: 19 saved, 6 skipped because they use names PvPoke's current data doesn't have.
- Step 3 built: the IV check tab. Waiting for the owner to test it.
- Step 4 built: the Rankings tab, with past cups, a shadow checkbox and full move counts. The owner reviewed it on December 23, 2026.
- Step 5 built: the tabs are linked and the battle simulator button is in. The owner tested it on December 23, 2026.
- Rankings page tweaks done December 23, 2026: recommended moveset, category scores, 4 move counts, team builder link.
- Step 6 done December 23, 2026: live at https://mrjonesdotmp3-gg.github.io/pogo-pvp/ with a home screen icon.
- Step 8 built December 23, 2026: the Events tab, reading ScrapedDuck. The owner tried it on his iPhone. Shadow raids now sit apart, and raids show dates where Leek Duck lists them.
- Step 7 done December 23, 2026: the nightly refresh runs every day at 9:17 UTC. Its first run, a test started by pushing it, succeeded: the bot committed only `data/status.json`, and the live site picked it up.

## Next

1. Every step in the plan is built, plus the polish round from December 23, 2026 (step 9). The owner tries it on the phone and reviews `LOG.md`.
2. Check the Actions tab after the first scheduled run, on December 24, 2026.
3. Ideas from the plan's "Later" list, when the owner wants them.
