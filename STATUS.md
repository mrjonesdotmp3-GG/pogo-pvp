# PokeRank IV: status

Last updated: December 25, 2026

**What it is:** a personal Pokémon GO PvP web app with an IV checker and PvPoke-style rankings. PokeRank IV is a working name.

## Where it stands

- Plan approved December 23, 2026. See `PLAN.md`.
- Mockup finished: https://claude.ai/artifact/C2qCqUDobjxZcuGsHioNtj
- Step 1 done: the public repository is on GitHub.
- Step 2 done: `tools/update_data.py` ran on December 23, 2026 and saved 14 leagues and cups with no warnings. Spot checks against PvPoke matched. Cup history starts that day.
- Old cups added from PvPoke's older files on December 23, 2026: 19 saved, 6 skipped because they use names PvPoke's current data doesn't have.
- Step 3 built: the IV check tab. The owner has tested the app on his phone and is happy with it.
- Step 4 built: the Rankings tab, with past cups, a shadow checkbox and full move counts. The owner reviewed it on December 23, 2026.
- Step 5 built: the tabs are linked and the battle simulator button is in. The owner tested it on December 23, 2026.
- Rankings page tweaks done December 23, 2026: recommended moveset, category scores, 4 move counts, team builder link.
- Step 6 done December 23, 2026: live at https://mrjonesdotmp3-gg.github.io/pogo-pvp/ with a home screen icon.
- Step 8 built December 23, 2026: the Events tab, reading ScrapedDuck. The owner tried it on his iPhone. Shadow raids now sit apart, and raids show dates where Leek Duck lists them.
- Step 7 done December 23, 2026: the nightly refresh runs every day at 9:17 UTC. Its first run, a test started by pushing it, succeeded: the bot committed only `data/status.json`, and the live site picked it up.
- Step 9 built December 23, 2026: the polish round, including stats with CMP, move timing, pictures and dark mode.
- Small fixes December 24, 2026: a gold ★ for recommended moves, and orange warnings again in light mode.
- The first two scheduled nightly runs, December 24 and 25, 2026, both worked. The second saved new Holiday Cup history.
- The owner put in his own app icons on December 25, 2026.

## Next

Every step in the plan is built and nothing is half done.

1. The owner checks two things on his phone: the gold ★ on recommended moves, and orange warnings in light mode.
2. The owner reviews `LOG.md` with Claude.
3. Ideas from the plan's "Later" list, when the owner wants them. Each needs his go-ahead first.
