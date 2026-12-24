"""
update_data.py - get PvPoke's data, trim it, check it, and save it for the app.

    python tools/update_data.py --dry-run     download and check, but save nothing
    python tools/update_data.py               download, check and save
    python tools/update_data.py --list-past   show old cups PvPoke still has files for
    python tools/update_data.py --add-past    save those old cups to the history, once
                                              (add --dry-run to check without saving)

What it saves, all inside the data folder:

    data/pokemon.json              every Pokemon and move, trimmed
    data/leagues.json              the leagues and cups the app can show
    data/rankings/<league>.json    the current rankings, one file each
    data/history/<league>/...      dated copies, saved only when rankings change
    data/history/index.json        which dated copies exist
    data/status.json               when this last ran, and any warnings

Three promises:

    1. Nothing is saved until the main data has been downloaded and checked.
    2. If one cup fails, its last good file stays and the rest carry on.
    3. This script never deletes anything, and never replaces a history file.

It uses only what comes with Python, so there is nothing to install.
Data comes from PvPoke (https://pvpoke.com) under the MIT License.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

SOURCE = "https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data"
PAST_CUPS = "https://api.github.com/repos/pvpoke/pvpoke/contents/src/data/rankings"
CHANGES = "https://api.github.com/repos/pvpoke/pvpoke/commits?per_page=1&path=src/data/rankings"
# PokeMiners keeps copies of the game's Pokemon pictures. The app shows them,
# so the script looks up each Pokemon's exact file name once a night.
PICTURE_TREES = "https://api.github.com/repos/PokeMiners/pogo_assets/git/trees"
PICTURE_FOLDER = ["Images", "Pokemon", "Addressable Assets"]
FORM_NAMES = {"alolan": "ALOLA", "galarian": "GALARIAN", "hisuian": "HISUIAN", "paldean": "PALDEA"}

# __file__ is this script, so the data folder is found from any starting folder.
DATA = Path(__file__).resolve().parent.parent / "data"

# PvPoke keeps the three open leagues apart from its list of cups. It writes
# "no limit" as 10000 CP.
MAIN_LEAGUES = [
    {"name": "Great League", "cup": "all", "cp": 1500},
    {"name": "Ultra League", "cup": "all", "cp": 2500},
    {"name": "Master League", "cup": "all", "cp": 10000},
]


class BadData(Exception):
    """Raised when something downloaded doesn't look right."""


def require(ok, message):
    if not ok:
        raise BadData(message)


# ---------------------------------------------------------------- download

def download(url, tries=3):
    """Fetch a URL and turn its JSON into Python data. Retries if it fails."""
    headers = {"User-Agent": "pogo-pvp-data-script"}
    # GitHub's nightly job hands the script a short-lived key, which lets it ask
    # GitHub's API more often. Run by hand, there is none, and that's fine.
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['GITHUB_TOKEN']}"
    request = urllib.request.Request(url, headers=headers)
    for attempt in range(1, tries + 1):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode("utf-8"))
        except (OSError, ValueError) as problem:  # connection trouble, or not JSON
            if attempt == tries:
                raise BadData(f"could not download {url} ({problem})")
            time.sleep(2 * attempt)


# ---------------------------------------------------------------- trim

def trim_pokemon(master):
    """Keep only the parts of each Pokemon that the app shows."""
    result = {}
    for p in master["pokemon"]:
        stats = p["baseStats"]
        family = p.get("family") or {}
        result[p["speciesId"]] = {
            "name": p["speciesName"],
            "dex": p["dex"],
            "types": [t for t in p["types"] if t and t != "none"],
            "stats": [stats["atk"], stats["def"], stats["hp"]],
            "fast": p.get("fastMoves", []),
            "charged": p.get("chargedMoves", []),
            "elite": p.get("eliteMoves", []),    # needs an Elite TM or an event
            "legacy": p.get("legacyMoves", []),  # moves no TM can teach
            "parent": family.get("parent"),
            "evolutions": family.get("evolutions", []),
            "released": p.get("released", True),
        }
    return result


def trim_moves(master):
    """Fast moves have energyGain above 0. Charged moves have an energy cost."""
    result = {}
    for m in master["moves"]:
        move = {
            "name": m["name"],
            "type": m["type"],
            "power": m["power"],
            "energy": m.get("energy", 0),
            "gain": m.get("energyGain", 0),
            "turns": m.get("turns", 1),
        }
        if m.get("buffs"):  # the move can raise or lower stats
            move["buffs"] = m["buffs"]
            move["buffTarget"] = m.get("buffTarget")
            move["buffChance"] = float(m.get("buffApplyChance", 1))
        result[m["moveId"]] = move
    return result


def trim_rankings(rows):
    """PvPoke's list is already in rank order: the first row is rank 1."""
    return [
        {
            "id": r["speciesId"],
            "score": r["score"],
            "moves": r.get("moveset", []),
            # Lead, closer, switch, charger, attacker and consistency, in PvPoke's order.
            "scores": r.get("scores", []),
            "wins": [[m["opponent"], m["rating"]] for m in r.get("matchups", [])],
            "losses": [[c["opponent"], c["rating"]] for c in r.get("counters", [])],
        }
        for r in rows
    ]


def find_leagues(master):
    """The three open leagues, plus every cup PvPoke shows on its rankings page."""
    leagues = [dict(league) for league in MAIN_LEAGUES]
    for f in master["formats"]:
        if not f.get("showFormat") or f.get("hideRankings") or f["cup"] == "custom":
            continue
        leagues.append({"name": f["title"], "cup": f["cup"], "cp": int(f["cp"])})

    unique = {}
    for league in leagues:
        # These names become file names, so allow only simple characters.
        require(re.fullmatch(r"[a-z0-9_-]+", league["cup"]), f"odd cup name: {league['cup']!r}")
        league["id"] = f"{league['cup']}-{league['cp']}"
        unique.setdefault(league["id"], league)
    return list(unique.values())


# ---------------------------------------------------------------- check

def check_pokemon(pokemon, moves):
    require(len(pokemon) > 800, f"only {len(pokemon)} Pokemon found")
    require(len(moves) > 200, f"only {len(moves)} moves found")

    # A new download should never be much smaller than the last good one.
    old = read_json(DATA / "pokemon.json")
    if old:
        require(len(pokemon) > 0.9 * len(old["pokemon"]), "far fewer Pokemon than last time")

    for pid, p in pokemon.items():
        require(all(isinstance(s, (int, float)) and s > 0 for s in p["stats"]), f"bad stats for {pid}")
        require(p["types"], f"no type for {pid}")

    # Two we have already checked by hand.
    for pid, stats in {"kingambit": [238, 203, 225], "azumarill": [112, 152, 225]}.items():
        require(pid in pokemon, f"{pid} is missing")
        if pokemon[pid]["stats"] != stats:
            print(f"  Note: {pid}'s base stats changed from {stats} to {pokemon[pid]['stats']}")


def find_pictures(pokemon):
    """Add each Pokemon's picture name, like "pm26.fALOLA" for Alolan Raichu.

    PvPoke's names and the picture names differ, so for "raichu_alolan" it tries
    the form ("ALOLA"), then the plain picture ("pm26"). A Pokemon with no
    picture gets none, and the app shows a blank. If the list of pictures can't
    be downloaded, last night's picture names are kept.
    """
    try:
        sha = "master"
        for folder in PICTURE_FOLDER:  # walk down to the pictures folder
            tree = download(f"{PICTURE_TREES}/{sha}")
            sha = next(t["sha"] for t in tree["tree"] if t["path"] == folder)
        names = {t["path"][:-len(".icon.png")] for t in download(f"{PICTURE_TREES}/{sha}")["tree"]
                 if t["path"].endswith(".icon.png") and ".s." not in t["path"]}  # ".s." files are shiny
        require(len(names) > 1000, f"only {len(names)} pictures listed")
    except (BadData, StopIteration, KeyError) as problem:
        old = (read_json(DATA / "pokemon.json") or {}).get("pokemon", {})
        for pid, p in pokemon.items():
            if old.get(pid, {}).get("pic"):
                p["pic"] = old[pid]["pic"]
        return f"pictures: kept last night's names ({problem})"

    for pid, p in pokemon.items():
        plain = f"pm{p['dex']}"
        parts = pid.removesuffix("_shadow").split("_")  # a shadow looks the same
        tries = []
        for i in range(1, len(parts)):  # "mr_mime_galarian" tries "mime_galarian", then "galarian"
            form = "_".join(parts[i:])
            tries.append(f"{plain}.f{FORM_NAMES.get(form, form.upper())}")
        # Some forms carry an extra word, like "pm128.fPALDEA_AQUA" for "tauros_aqua".
        endings = [t.split(".f", 1)[1] for t in tries]
        tries += sorted(n for n in names if n.startswith(f"{plain}.f") and any(n.endswith(f"_{e}") for e in endings))
        tries.append(plain)
        # Last, any form of the same Pokemon, for ones like Unown that have no plain picture.
        tries += sorted(n for n in names if n.startswith(f"{plain}.f"))
        pic = next((t for t in tries if t in names), None)
        if pic:
            p["pic"] = pic
    return None


def check_rankings(rows, league, pokemon):
    fewest = 300 if league["cup"] == "all" else 10
    require(len(rows) >= fewest, f"only {len(rows)} Pokemon ranked")
    require(len({r["id"] for r in rows}) == len(rows), "a Pokemon is listed twice")
    for r in rows:
        require(r["id"] in pokemon, f"unknown Pokemon {r['id']}")
        require(0 <= r["score"] <= 100, f"score out of range for {r['id']}")
        require(r["moves"], f"no moves for {r['id']}")
        require(len(r["scores"]) == 6, f"not six category scores for {r['id']}")
    scores = [r["score"] for r in rows]
    require(scores == sorted(scores, reverse=True), "not in score order")


# ---------------------------------------------------------------- save

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def write_json(path, content):
    """Write to a temporary file, then swap it in. A crash can't leave half a file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    text = json.dumps(content, ensure_ascii=False, separators=(",", ":"))
    temporary.write_text(text, encoding="utf-8")
    os.replace(temporary, path)


def save_history(league, rows, today, index):
    """Save a dated copy if the rankings differ from the last copy."""
    folder = DATA / "history" / league["id"]
    slim = [[r["id"], r["score"], r["moves"]] for r in rows]
    entry = index.setdefault(league["id"], {"cup": league["cup"], "cp": league["cp"], "copies": []})
    entry["name"] = league["name"]

    if entry["copies"]:
        last = read_json(folder / f"{entry['copies'][-1]}.json")
        if last and last["rankings"] == slim:
            return False

    copy, number = today, 2
    while (folder / f"{copy}.json").exists():  # never replace an earlier copy
        copy, number = f"{today}-{number}", number + 1
    write_json(folder / f"{copy}.json", {"name": league["name"], "date": today, "rankings": slim})
    entry["copies"].append(copy)
    return True


# ---------------------------------------------------------------- main steps

def find_past_cups(master):
    """Cups PvPoke has a folder for, but no longer shows on its rankings page."""
    current = {league["cup"] for league in find_leagues(master)}
    folders = {item["name"] for item in download(PAST_CUPS) if item["type"] == "dir"}
    return sorted(folders - current)


def list_past_cups(source):
    past = find_past_cups(download(f"{source}/gamemaster.json"))
    print(f"PvPoke still has files for {len(past)} cups it no longer shows:")
    for name in past:
        print(f"  {name}")


def add_past_cups(source, dry_run):
    """Save PvPoke's old cups to the history. Meant to be run once, by hand.

    PvPoke doesn't record when a cup was played. The date used is the day its
    file last changed, and "fromOldFiles" tells the app to say so.
    """
    master = download(f"{source}/gamemaster.json")
    pokemon = trim_pokemon(master)
    titles = {(f["cup"], int(f["cp"])): f["title"] for f in master["formats"]}
    index = read_json(DATA / "history" / "index.json") or {}
    saved = skipped = 0

    for cup in find_past_cups(master):
        try:
            require(re.fullmatch(r"[a-z0-9_-]+", cup), "odd cup name")
            files = [item["name"] for item in download(f"{PAST_CUPS}/{cup}/overall")]
        except (BadData, KeyError, TypeError) as problem:
            skipped += 1
            print(f"  SKIPPED  {cup}: {problem}")
            continue

        for file in sorted(files):
            size = re.fullmatch(r"rankings-(\d+)\.json", file)
            if not size:
                continue
            cp = int(size[1])
            league = {"id": f"{cup}-{cp}", "cup": cup, "cp": cp,
                      "name": titles.get((cup, cp), f"{cup.capitalize()} ({cp} CP)")}
            if league["id"] in index:
                print(f"  already saved  {league['name']}")
                continue
            try:
                rows = trim_rankings(download(f"{source}/rankings/{cup}/overall/{file}"))
                check_rankings(rows, league, pokemon)
                changes = download(f"{CHANGES}/{cup}/overall/{file}")
                require(changes, "no date found")
                date = changes[0]["commit"]["committer"]["date"][:10]
                require(re.fullmatch(r"\d{4}-\d\d-\d\d", date), f"odd date {date!r}")
            except (BadData, KeyError, TypeError) as problem:
                skipped += 1
                print(f"  SKIPPED  {league['name']}: {problem}")
                continue
            print(f"  ok       {league['name']}: {len(rows)} ranked, file last changed {date}")
            if not dry_run:
                save_history(league, rows, date, index)
                index[league["id"]]["fromOldFiles"] = [date]
                write_json(DATA / "history" / "index.json", index)
            saved += 1

    if dry_run:
        print(f"\nDry run: {saved} old rankings would be saved, {skipped} skipped. Nothing was saved.")
    else:
        print(f"\nSaved {saved} old rankings, {skipped} skipped.")


def update(source, dry_run):
    print("Downloading Pokemon and moves...")
    master = download(f"{source}/gamemaster.json")
    pokemon, moves = trim_pokemon(master), trim_moves(master)
    check_pokemon(pokemon, moves)
    picture_note = find_pictures(pokemon)
    leagues = find_leagues(master)
    print(f"  {len(pokemon)} Pokemon and {len(moves)} moves look good.")

    print(f"Downloading {len(leagues)} leagues and cups...")
    rankings, warnings = {}, [picture_note] if picture_note else []
    with_pictures = sum(1 for p in pokemon.values() if p.get("pic"))
    print(f"  {with_pictures} of {len(pokemon)} Pokemon have a picture.")
    for league in leagues:
        try:
            rows = trim_rankings(download(f"{source}/rankings/{league['cup']}/overall/rankings-{league['cp']}.json"))
            check_rankings(rows, league, pokemon)
        except (BadData, KeyError, TypeError) as problem:
            if league["cup"] == "all":  # an open league must work, or we stop
                raise BadData(f"{league['name']}: {problem}")
            warnings.append(f"{league['name']}: {problem}")
            print(f"  SKIPPED  {league['name']}: {problem}")
            continue
        rankings[league["id"]] = rows
        print(f"  ok       {league['name']}: {len(rows)} ranked, #1 is {pokemon[rows[0]['id']]['name']}")

    if dry_run:
        print("\nDry run: everything above was checked, and nothing was saved.")
        return

    now = datetime.now(timezone.utc)
    today = now.strftime("%Y-%m-%d")
    index = read_json(DATA / "history" / "index.json") or {}
    new_copies = 0

    write_json(DATA / "pokemon.json", {"pokemon": pokemon, "moves": moves})
    for league in leagues:
        if league["id"] in rankings:
            write_json(DATA / "rankings" / f"{league['id']}.json", rankings[league["id"]])
            new_copies += save_history(league, rankings[league["id"]], today, index)
    write_json(DATA / "history" / "index.json", index)

    # List a skipped cup only if an earlier good file exists to show.
    shown = [g for g in leagues if (DATA / "rankings" / f"{g['id']}.json").exists()]
    write_json(DATA / "leagues.json", shown)
    write_json(DATA / "status.json", {
        "updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pvpokeVersion": master.get("timestamp"),
        "warnings": warnings,
    })
    print(f"\nSaved. {new_copies} new history copies, {len(warnings)} warnings.")


def main():
    parser = argparse.ArgumentParser(description="Update the app's data from PvPoke.")
    parser.add_argument("--dry-run", action="store_true", help="download and check, but save nothing")
    parser.add_argument("--list-past", action="store_true", help="show old cups PvPoke still has files for")
    parser.add_argument("--add-past", action="store_true", help="save those old cups to the history, once")
    parser.add_argument("--source", default=SOURCE, help=argparse.SUPPRESS)  # used for testing
    options = parser.parse_args()

    try:
        if options.list_past:
            list_past_cups(options.source)
        elif options.add_past:
            add_past_cups(options.source, options.dry_run)
        else:
            update(options.source, options.dry_run)
    except (BadData, KeyError, TypeError) as problem:
        # Exit code 1 tells GitHub's nightly job that this run failed.
        sys.exit(f"\nStopped before saving anything: {type(problem).__name__}: {problem}")


if __name__ == "__main__":
    main()
