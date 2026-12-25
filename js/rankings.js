/*
  rankings.js - the Rankings screen: PvPoke's list for the chosen league, and a
  page for each Pokemon with its rank, moves, wins and losses.

  It uses what app.js sets up: state, pokemon, moves, leagues, rankings, make()
  and draw(). Like the IV check, it rebuilds itself from state on every change.
*/
const LIST_LENGTH = 100;  // rows shown before "Show all"
const SAME_TYPE = 1.2;    // the game's bonus when a move's type matches the Pokemon's
const SHADOW = 1.2;       // a shadow Pokemon's attack bonus
const MAX_ENERGY = 100;   // a Pokemon can't store more energy than this
const USES = 4;           // move counts are shown for this many charged moves in a row
const CATEGORIES = ['Lead', 'Closer', 'Switch', 'Charger', 'Attacker', 'Consistency'];  // PvPoke's order
const isShadow = (id) => id.endsWith('_shadow');

const nameOf = (id) => (pokemon[id] ? pokemon[id].name : id);  // the id, if PvPoke's data has no name for it
const moveName = (id) => (moves[id] ? moves[id].name : id);

// Elite TM moves get a *, moves no TM can teach get a †, like PvPoke shows them.
function moveMark(who, id) {
  const p = pokemon[who];
  if (p && p.elite.includes(id)) return '*';
  if (p && p.legacy.includes(id)) return '†';
  return '';
}

/* ------------------------------------------------------------ switching screens */

function pickScreen(name) {
  // Coming from IV check: open the selected Pokemon's page, or the list if none.
  if (name === 'rankings' && state.screen !== 'rankings') {
    state.page = pokemon[state.pokemon] ? state.pokemon : '';
    state.fastMove = '';
  }
  state.screen = name;
  for (const button of $('screens').children) button.setAttribute('aria-pressed', button.dataset.screen === name);
  $('iv-tab').hidden = name !== 'iv';
  $('rank-tab').hidden = name !== 'rankings';
  $('events-tab').hidden = name !== 'events';
  document.body.dataset.screen = name;  // style.css hides the league tabs on Events
  draw();
  window.scrollTo(0, 0);
}

function openPage(id) {
  if (!state.page) state.listScroll = window.scrollY;
  state.fastMove = '';
  showPokemon(id);
  window.scrollTo(0, 0);
}

// Shows a Pokemon's page and selects it for IV check too.
function showPokemon(id) {
  state.page = id;
  if (pokemon[id]) pickPokemon(id);  // pickPokemon is in app.js, and redraws
  else draw();
}

// Back to the list, with the selected Pokemon in the middle of the screen.
// If it's below the first 100, the whole list is shown so it can be.
// If it isn't in the list at all, go back to where the list was left.
function closePage() {
  state.page = '';
  const rows = rankings[currentLeague().id] || [];
  if (rows.findIndex((row) => row.id === state.pokemon) >= LIST_LENGTH) state.showAll = true;
  draw();
  const picked = $('ranks').querySelector('.rank-row.picked');
  if (picked) picked.scrollIntoView({ block: 'center' });
  else window.scrollTo(0, state.listScroll);
}

$('screens').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) pickScreen(button.dataset.screen);
};
$('show-counts').checked = state.showCounts;
$('show-counts').onchange = (event) => {
  state.showCounts = event.target.checked;
  remember('showCounts', state.showCounts ? 'on' : 'off');
  draw();
};
$('rank-find').oninput = (event) => {
  state.rankQuery = event.target.value;
  draw();
};
$('rank-find').onkeydown = (event) => {
  if (event.key === 'Enter') event.target.blur();  // closes the iPhone keyboard
};

/* ------------------------------------------------------------ drawing */

function drawRankings() {
  const league = currentLeague();
  $('rank-list').hidden = Boolean(state.page);
  $('rank-page').hidden = !state.page;
  if (state.page) drawPage(league);
  else drawList(league);
}

// A short note, shown in place of the list or a part of a page.
const notice = (text) => make('p', 'card note', text);

function drawList(league) {
  $('rank-label').textContent = `Search ${league.name} rankings`;
  $('past-note').hidden = !league.past;
  if (league.past) $('past-note').textContent = `A past cup. This is PvPoke’s ranking as it was on ${longDate(league.past)}.`;

  const rows = rankings[league.id];
  if (!rows) {
    const text = failed.has(league.id) ? 'These rankings didn’t load. Check your connection and reload the page.' : 'Loading rankings…';
    $('ranks').replaceChildren(notice(text));
    return;
  }

  // Rank is the place in PvPoke's list, so it's worked out before searching.
  const typed = simplify(state.rankQuery);
  const parts = typed ? typed.split(' ') : [];
  const hits = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => parts.every((part) => simplify(nameOf(row.id)).includes(part)));

  if (!hits.length) {
    $('ranks').replaceChildren(notice(`No Pokémon in the ${league.name} rankings matches that.`));
    return;
  }
  const shown = state.showAll || typed ? hits : hits.slice(0, LIST_LENGTH);
  const card = make('div', 'card', ...shown.map(({ row, rank }) => listRow(row, rank)));
  if (shown.length < hits.length) {
    const more = make('button', 'more', `Show all ${comma(hits.length)}`);
    more.onclick = () => { state.showAll = true; draw(); };
    card.append(more);
  }
  $('ranks').replaceChildren(card);
}

function listRow(row, rank) {
  const types = make('span', 'types');
  for (const type of pokemon[row.id] ? pokemon[row.id].types : []) {
    const dot = make('span', 'dot');
    dot.style.background = TYPE_COLORS[type];
    dot.setAttribute('aria-hidden', 'true');
    types.append(dot, make('span', '', typeName(type)));
  }
  // With counts on: "Mud Shot, Aqua Tail* 4, Stone Edge 9-", counted from the first (fast) move.
  const fast = moves[row.moves[0]];
  const withCount = (id, i) => {
    const text = moveName(id) + moveMark(row.id, id);
    return state.showCounts && i > 0 && fast && moves[id] ? `${text} ${shortCount(fast, moves[id])}` : text;
  };
  const moveList = row.moves.map(withCount).join(', ');
  const button = make('button', 'rank-row',
    make('span', 'num', `#${comma(rank)}`),
    picture(row.id, 'row-pic'),
    make('span', '', make('span', 'name', nameOf(row.id)), types, make('span', 'moves', moveList)),
    make('span', `score ${scoreTier(row.score)}`, String(row.score)));
  if (row.id === state.pokemon) button.classList.add('picked');  // the one selected
  button.onclick = () => openPage(row.id);
  return button;
}

/* ------------------------------------------------------------ a Pokemon's page */

function drawPage(league) {
  const id = state.page;
  const p = pokemon[id];
  const rows = rankings[league.id];
  const at = rows ? rows.findIndex((row) => row.id === id) : -1;
  const entry = at >= 0 ? rows[at] : null;

  const back = make('button', 'back', '‹ Back to all rankings');
  back.onclick = closePage;
  // A band in the Pokemon's main type colour, with its picture.
  const band = make('div', 'band', picture(id, 'band-pic'),
    make('div', '', make('h1', '', nameOf(id)), make('div', 'chips', ...(p ? p.types.map(typeChip) : []))));
  if (p) band.style.setProperty('--type', TYPE_COLORS[p.types[0]]);
  const toggle = shadowToggle(id);
  if (toggle) band.lastChild.append(toggle);
  const head = make('div', 'page-head', back, band);
  const parts = [head];

  parts.push(drawRank(league, rows, at, entry));
  if (!p) {
    parts.push(notice('PvPoke’s data has no stats or moves for this Pokémon.'));
  } else {
    parts.push(drawMyIvs(id, league), battleLink(id, league), teamLink(id, league, entry));
    const fast = drawFastMoves(id, entry);
    parts.push(fast.card, drawChargedMoves(id, entry, fast.picked), drawTiming(fast.picked, rows));
    const shadowNote = isShadow(id) ? `, and the ×${SHADOW} shadow attack bonus` : '';
    parts.push(make('p', 'small', star(), ` PvPoke’s recommended moves. Damage includes the ×${SAME_TYPE} bonus for moves that match ${p.name}’s type${shadowNote}. `
      + 'Fast moves is how many it takes to reach the 1st, 2nd, 3rd and 4th charged move in a row, as leftover energy carries over.'));
  }
  parts.push(drawMatchups(league, rows, entry));
  $('rank-page').replaceChildren(...parts);
}

function drawRank(league, rows, at, entry) {
  let rank = '…';
  let score = '…';
  let missing = '';
  if (failed.has(league.id)) {
    rank = score = '–';
    missing = 'These rankings didn’t load. Check your connection and reload the page.';
  } else if (rows && !entry) {
    rank = score = '–';
    missing = `Not in PvPoke’s ${league.name} rankings. It may not be allowed in this league, or PvPoke may not rank it.`;
  } else if (entry) {
    rank = `#${comma(at + 1)}`;
    score = String(entry.score);
  }

  const card = make('div', 'card pvp', make('div', 'pvp-top',
    make('div', '', make('div', 'label', `PvP rank, ${league.name}`), make('div', 'big', rank)),
    make('div', 'right', make('div', 'label', 'Score out of 100'), make('div', `mid ${entry ? scoreTier(entry.score) : ''}`, score))));
  if (missing) card.append(make('p', 'warning', missing));

  if (entry) {
    card.append(make('div', 'best', make('div', 'label', 'Recommended moveset'),
      make('div', 'best-moves', entry.moves.map(moveName).join(', '))));
    // Past cups saved only the overall score, so they have no category scores.
    if (entry.scores && entry.scores.length === CATEGORIES.length) {
      card.append(make('div', 'categories', ...CATEGORIES.map((name, i) =>
        make('div', 'category', make('div', 'label', name), make('b', '', String(entry.scores[i]))))));
    }
  }
  return card;
}

// Your own IV rank in this league, from the IVs set on the IV check screen.
function drawMyIvs(id, league) {
  const cap = league.cp === NO_LIMIT ? Infinity : league.cp;
  const weak = tooWeak(id, league);
  let text = `${state.ivs.join(' / ')} is ${weak}`;
  if (!weak) {
    const mine = IV.find(pokemon[id].stats, cap, state.ivs);
    text = `${state.ivs.join(' / ')} is IV rank #${comma(mine.rank)}, level ${mine.level}, ${comma(mine.cp)} CP`;
  }
  const button = make('button', 'check-ivs',
    make('span', '', make('span', 'check-title', 'Check IVs'), make('span', 'block', text)),
    make('span', 'arrow', '›'));
  button.onclick = () => pickScreen('iv');
  return button;
}

// A link that opens PvPoke's battle simulator with this Pokemon filled in, at
// your IVs and the level that fits the league. PvPoke reads "p1" as
// id-level-attack-defense-HP-4-4-1-1: the 4s mean no attack or defense boosts
// (PvPoke adds 4 to avoid minus signs), then its own defaults for shield
// baiting (1, selectively) and move timing (1, on).
function battleLink(id, league) {
  let who = id;
  if (pokemon[id] && !tooWeak(id, league)) {
    const cap = league.cp === NO_LIMIT ? Infinity : league.cp;
    const mine = IV.find(pokemon[id].stats, cap, state.ivs);
    who = [id, mine.level, ...state.ivs, 4, 4, 1, 1].join('-');
  }
  const link = make('a', 'battle', 'Battle it in PvPoke’s simulator ↗');
  link.href = `https://pvpoke.com/battle/?cp=${league.cp}&p1=${encodeURIComponent(who)}`;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

// A link that opens PvPoke's team builder with this Pokemon in it, with your
// IVs and PvPoke's recommended moves. PvPoke runs its battles there and
// suggests teammates and threats. Its link reads
// team-builder/cup/cp/id-level-attack-defense-HP-m-FAST-CHARGED-CHARGED.
function teamLink(id, league, entry) {
  let who = id;
  if (pokemon[id] && !tooWeak(id, league)) {
    const cap = league.cp === NO_LIMIT ? Infinity : league.cp;
    const mine = IV.find(pokemon[id].stats, cap, state.ivs);
    who = [id, mine.level, ...state.ivs].join('-');
  }
  if (entry) who += `-m-${entry.moves.join('-')}`;
  const link = make('a', 'battle', 'Find teammates in PvPoke’s team builder ↗');
  link.href = `https://pvpoke.com/team-builder/${league.cup}/${league.cp}/${encodeURIComponent(who)}`;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

// The moves it can learn, plus any in PvPoke's best set that the list leaves out.
function moveList(listed, best) {
  return [...new Set([...best, ...listed])];
}

const swatch = (type, height) => {
  const bar = make('span', 'swatch');
  bar.style.background = TYPE_COLORS[type] || '#8495A8';
  bar.style.height = `${height}px`;
  bar.setAttribute('aria-hidden', 'true');
  return bar;
};

function damage(id, move) {
  const sameType = pokemon[id].types.includes(move.type) ? SAME_TYPE : 1;
  const shadow = isShadow(id) ? SHADOW : 1;
  return String(Math.round(move.power * sameType * shadow * 10) / 10);
}

// A gold star after the moves in PvPoke's recommended moveset, on a Pokemon's page.
// (The rankings list keeps PvPoke's * for Elite TM moves, so the page uses a different mark.)
const recommended = (entry, moveId) => (entry && entry.moves.includes(moveId) ? star() : '');
const star = () => {
  const mark = make('span', 'star', '★');
  mark.setAttribute('aria-label', 'recommended');
  return mark;
};

// A small label for moves that need an Elite TM or can't be taught at all.
function tmLabel(id, move) {
  const mark = moveMark(id, move);
  return mark === '*' ? make('span', 'tm', 'Elite TM') : mark === '†' ? make('span', 'tm', 'No TM') : '';
}

function drawFastMoves(id, entry) {
  const list = moveList(pokemon[id].fast, entry ? entry.moves.slice(0, 1) : []);
  const picked = list.includes(state.fastMove) ? state.fastMove : list[0];

  const card = make('div', 'card moves', make('h2', '', 'Fast moves'), make('div', 'move head',
    make('span', '', 'Tap to compare'), make('span', 'right', 'Damage'), make('span', 'right', 'Energy'), make('span', 'right', 'Turns')));
  for (const moveId of list) {
    const move = moves[moveId];
    const name = make('span', 'what', swatch(move && move.type, 24), make('span', '', make('b', '', moveName(moveId), recommended(entry, moveId)), tmLabel(id, moveId)));
    const row = make('button', 'move', name,
      make('span', 'right', move ? damage(id, move) : '–'),
      make('span', 'right', move ? String(move.gain) : '–'),
      make('span', 'right', move ? String(move.turns) : '–'));
    row.setAttribute('aria-pressed', moveId === picked);
    row.onclick = () => { state.fastMove = moveId; draw(); };
    card.append(row);
  }
  return { card, picked };
}

function drawChargedMoves(id, entry, fastId) {
  const fast = moves[fastId];
  const list = moveList(pokemon[id].charged, entry ? entry.moves.slice(1) : []);

  const card = make('div', 'card moves', make('h2', '', 'Charged moves'), make('div', 'move head',
    make('span', '', `With ${moveName(fastId)}`), make('span', 'right', 'Damage'), make('span', 'right', 'Energy'), make('span', 'right', 'Fast moves')));
  for (const moveId of list) {
    const move = moves[moveId];
    const kind = make('span', 'small', move ? typeName(move.type) : 'No move data', tmLabel(id, moveId));
    // How many fast moves it takes to have enough energy for this charged move.
    const count = move && fast ? moveCounts(fast, move) : '–';
    card.append(make('div', 'move charged',
      make('span', 'what', swatch(move && move.type, 32), make('span', '', make('b', 'block', moveName(moveId), recommended(entry, moveId)), kind)),
      make('span', 'right', move ? damage(id, move) : '–'),
      make('span', 'right', move ? String(move.energy) : '–'),
      make('b', 'right', count)));
  }
  return card;
}

function drawMatchups(league, rows, entry) {
  if (!entry) return '';
  if (!entry.wins) return notice('Key wins and losses weren’t saved for past cups.');
  const column = (title, list) => make('div', '', make('h2', '', title), ...list.map(([who]) => make('div', 'versus', nameOf(who))));
  return make('div', 'card matchups', column('Beats', entry.wins), column('Loses to', entry.losses));
}

/* ------------------------------------------------------------ shadow and move counts */

// A checkbox that switches between the normal and shadow form. PvPoke ranks
// them separately, so the rank, score and best moves change with it.
// Only shown when both forms are in PvPoke's data.
function shadowToggle(id) {
  const normal = id.replace(/_shadow$/, '');
  const shadow = `${normal}_shadow`;
  if (!pokemon[normal] || !pokemon[shadow]) return null;
  const box = make('input');
  box.type = 'checkbox';
  box.checked = isShadow(id);
  box.onchange = () => showPokemon(box.checked ? shadow : normal);
  box.setAttribute('role', 'switch');
  return make('label', 'switch shadow', box, 'Shadow');
}

// Fast moves needed for the 1st to 4th use of a charged move in a row,
// e.g. "5-5-4-5". Energy left over from one use counts towards the next.
function moveCounts(fast, charged) {
  const counts = countList(fast, charged);
  return counts ? counts.join('-') : '–';
}

// PvPoke's short form for lists: "6" if every use takes 6 fast moves, or
// "6-" if it changes, as in 6-5-6-5.
function shortCount(fast, charged) {
  const counts = countList(fast, charged);
  if (!counts) return '–';
  return counts.every((count) => count === counts[0]) ? String(counts[0]) : `${counts[0]}-`;
}

// The counts as numbers, [6, 5, 6, 5], or null without the energy figures.
function countList(fast, charged) {
  if (!(fast.gain > 0) || !(charged.energy > 0)) return null;
  const counts = [];
  let energy = 0;
  for (let use = 0; use < USES; use++) {
    let count = 0;
    while (energy < charged.energy) {
      energy = Math.min(MAX_ENERGY, energy + fast.gain);
      count++;
    }
    energy -= charged.energy;
    counts.push(count);
  }
  return counts;
}

/* ------------------------------------------------------------ move timing */

// When to throw a charged move so the opponent gets no free turn. If you throw
// in the middle of their fast move, they finish it during your charged move
// for free. This follows PvPoke's simulator: throw when the opponent's fast
// move has 1 turn left (2 turns in some match-ups), and don't bother when both
// moves are the same length, or yours is a whole multiple of theirs.
function timingTarget(yours, theirs) {
  if (yours === theirs || (yours % theirs === 0 && yours > theirs)) return 0;
  if (yours >= 4 || (yours >= 3 && theirs === 5) || (yours === 2 && theirs === 4)) return 2;
  return 1;
}

// Which of your fast moves to throw after, counted from when both Pokemon
// start fast moves together: [1, 4, 7], or null for any time.
function bestTiming(yours, theirs, count = 3) {
  const target = timingTarget(yours, theirs);
  if (!target) return null;
  const found = [];
  for (let k = 1; found.length < count && k <= 60; k++) {
    const left = (theirs - (k * yours) % theirs) % theirs;  // turns left on their fast move
    if (left > 0 && left <= target) found.push(k);
  }
  return found;
}

function drawTiming(fastId, rows) {
  const fast = moves[fastId];
  if (!fast || !(fast.turns > 0)) return '';
  const card = make('div', 'card moves', make('h2', '', `Move timing with ${moveName(fastId)}`),
    make('div', 'timing head', make('span', '', 'Their fast move'), make('span', '', 'Throw after your fast move')));
  const examples = commonFastMoves(rows);
  for (let turns = 1; turns <= 5; turns++) {
    const when = bestTiming(fast.turns, turns);
    const text = when ? `${when.map(ordinal).join(', ')}…` : 'Any time';
    card.append(make('div', 'timing',
      make('span', '', make('b', 'block', `${turns} turn${turns > 1 ? 's' : ''}`), make('span', 'small block', (examples[turns] || []).join(', '))),
      make('b', when ? '' : 'soft', text)));
  }
  card.append(make('p', 'small pad', 'Counted from when you both start fast moves together, as at the start or right after a charged move. '
    + 'Following this, your charged move lands as their fast move finishes, so they get no free turn. Examples are common fast moves in this league.'));
  return card;
}

const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// The most used fast moves of each length among the league's top 100, as examples.
function commonFastMoves(rows) {
  const byTurns = {};
  for (const row of (rows || []).slice(0, LIST_LENGTH)) {
    const move = moves[row.moves[0]];
    if (!move) continue;
    const tally = (byTurns[move.turns] = byTurns[move.turns] || {});
    tally[row.moves[0]] = (tally[row.moves[0]] || 0) + 1;
  }
  const result = {};
  for (const [turns, tally] of Object.entries(byTurns)) {
    result[turns] = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => moveName(id));
  }
  return result;
}
