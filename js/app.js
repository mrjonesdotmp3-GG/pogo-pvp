/*
  app.js - runs the screen: loads the data, reacts to taps, draws the results.

  Everything the screen shows comes from "state". A tap changes state, then
  draw() rebuilds the results from it.
*/
// Settings kept between visits, in the browser's own storage on the phone.
// Private browsing can refuse it, so a failure just means nothing is kept.
function recall(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function remember(key, value) {
  try { localStorage.setItem(key, value); } catch { /* not kept */ }
}

const state = {
  pokemon: '',        // id of the selected Pokemon, or '' for none
  ivs: [0, 0, 0],     // attack, defense, HP
  league: 'all-1500', // Great League
  cup: '',            // last cup picked, so going back to Cups returns to it
  showMore: false,    // top 25 instead of top 10
  screen: 'iv',       // 'iv', 'rankings' or 'events'
  rankQuery: '',      // what's typed in the Rankings search
  showAll: false,     // the whole ranking list instead of the top 100
  page: '',           // id of the Pokemon whose Rankings page is open, or '' for the list
  fastMove: '',       // fast move picked on that page, to compare charged moves with
  listScroll: 0,      // where the list was scrolled to, for coming back to it
  showCounts: recall('showCounts') !== 'off', // move counts in the Rankings list
  eventsView: 'events', // 'events' or 'raids', on the Events screen
  openEvent: '',      // id of the event whose details are open
};

const MAIN_TABS = { 'all-1500': 'Great', 'all-2500': 'Ultra', 'all-10000': 'Master' };
const NO_LIMIT = 10000;  // how PvPoke writes "no CP cap"
const STAT_NAMES = ['Attack', 'Defense', 'HP'];
const TYPE_COLORS = {
  normal: '#66665C', fire: '#B5471B', water: '#2F6DB5', grass: '#3A7733', electric: '#F2CB3A', ice: '#9ADBE0',
  fighting: '#A8324A', poison: '#87409B', ground: '#865A2A', flying: '#A9BDF0', psychic: '#B8326A', bug: '#626F12',
  rock: '#74632F', ghost: '#5C4B94', dragon: '#3F49B8', dark: '#463F50', steel: '#AEBCCA', fairy: '#F0B6D8',
};
const DARK_TEXT = ['electric', 'ice', 'flying', 'steel', 'fairy'];

let pokemon = {};     // every Pokemon, by id
let moves = {};       // every move, by id
let leagues = [];     // leagues and cups, then past cups
let searchList = [];  // what the search box looks through
const rankings = {};  // league id -> PvPoke's list for it, best first
const ranked = {};    // league id -> the Pokemon in that list, for quick look-ups
const failed = new Set();  // leagues whose list didn't load

const $ = (id) => document.getElementById(id);
const comma = (n) => n.toLocaleString('en-US');
// "2025-05-22" -> "May 22, 2025". The T12:00 keeps the time zone from moving it a day.
const longDate = (day) => new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

// Makes an element: make('p', 'note', 'Hello') is <p class="note">Hello</p>
function make(tag, className = '', ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  if (tag === 'button') element.type = 'button';
  return element;
}

/* ------------------------------------------------------------ data */

async function load(file) {
  const response = await fetch(`data/${file}`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return response.json();
}

async function start() {
  buildIvBars();
  try {
    const [main, list, status, history] = await Promise.all([
      load('pokemon.json'), load('leagues.json'), load('status.json'),
      load('history/index.json').catch(() => ({})),  // without it there are just no past cups
    ]);
    pokemon = main.pokemon;
    moves = main.moves;
    leagues = [...list, ...pastCups(list, history)];
    buildSearchList();
    buildLeagues();
    const day = new Date(status.updated).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    $('updated').textContent = `, updated ${day}`;
    draw();
  } catch (problem) {
    console.error(problem);
    $('results').replaceChildren(make('p', 'card note', 'The Pokémon data didn’t load. Check your connection and reload the page.'));
  }
}

// Cups in the history that PvPoke no longer runs. Each opens its newest saved copy.
function pastCups(current, history) {
  const now = new Set(current.map((league) => league.id));
  return Object.entries(history)
    .filter(([id, cup]) => !now.has(id) && cup.copies && cup.copies.length)
    .map(([id, cup]) => ({ name: cup.name || id, cup: cup.cup, cp: cup.cp, id, past: cup.copies[cup.copies.length - 1] }))
    .sort((a, b) => b.past.localeCompare(a.past));  // newest first
}

// PvPoke's list for a league, fetched the first time it's needed.
// Past cups were saved without wins and losses, so those are null.
async function loadRankings(id) {
  if (rankings[id] || failed.has(id)) return;
  const league = leagues.find((one) => one.id === id);
  try {
    if (league.past) {
      const copy = await load(`history/${id}/${league.past}.json`);
      rankings[id] = copy.rankings.map(([who, score, moveIds]) => ({ id: who, score, moves: moveIds, wins: null, losses: null }));
    } else {
      rankings[id] = await load(`rankings/${id}.json`);
    }
    ranked[id] = new Set(rankings[id].map((row) => row.id));
  } catch (problem) {
    console.error(problem);  // the IV ranks still work without it
    failed.add(id);
  }
  if (state.league === id) draw();
}

/* ------------------------------------------------------------ league */

const currentLeague = () => leagues.find((league) => league.id === state.league);
const isCup = (id) => !(id in MAIN_TABS);

function buildLeagues() {
  const cups = leagues.filter((league) => isCup(league.id) && !league.past);
  const past = leagues.filter((league) => league.past);
  state.cup = cups.length ? cups[0].id : '';

  const tabs = Object.entries(MAIN_TABS).map(([id, name]) => {
    const tab = make('button', '', name);
    tab.dataset.league = id;
    tab.onclick = () => pickLeague(id);
    return tab;
  });
  if (cups.length || past.length) {
    const tab = make('button', '', 'Cups');
    tab.dataset.league = 'cups';
    tab.onclick = () => pickLeague(state.cup);
    tabs.push(tab);
  }
  $('leagues').replaceChildren(...tabs);

  const limit = (cup) => (cup.cp === NO_LIMIT ? 'no CP limit' : `${comma(cup.cp)} CP`);
  const now = make('optgroup');
  now.label = 'Cups now';
  now.append(...cups.map((cup) => new Option(`${cup.name}, ${limit(cup)}`, cup.id)));
  const old = make('optgroup');
  old.label = 'Past cups, with the date they were saved';
  old.append(...past.map((cup) => new Option(`${cup.name}, ${limit(cup)}, ${longDate(cup.past)}`, cup.id)));
  $('cups').replaceChildren(...[now, old].filter((group) => group.children.length));
  $('cups').onchange = (event) => pickLeague(event.target.value);
  pickLeague(state.league);
}

function pickLeague(id) {
  state.league = id;
  if (isCup(id)) state.cup = id;
  for (const tab of $('leagues').children) {
    tab.setAttribute('aria-pressed', tab.dataset.league === (isCup(id) ? 'cups' : id));
  }
  $('cups').hidden = !isCup(id);
  $('cups').value = state.cup;
  loadRankings(id);
  draw();
}

/* ------------------------------------------------------------ search */

// "Farfetch'd" -> "farfetchd", "Flabébé" -> "flabebe", "Ho-Oh" -> "ho oh"
const simplify = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function buildSearchList() {
  const seen = new Set();
  searchList = [];
  for (const [id, p] of Object.entries(pokemon)) {
    if (seen.has(p.name)) continue;  // PvPoke lists a few Pokemon twice
    seen.add(p.name);
    searchList.push({ id, words: simplify(p.name), form: /_(shadow|mega|primal)/.test(id), released: p.released, dex: p.dex });
  }
}

// Splits "azu 0 15 14" into the name and the IVs.
function readQuery(text) {
  const full = text.match(/^(.*?)(?:^|[\s,]+)(\d{1,2})[\s\/,]+(\d{1,2})[\s\/,]+(\d{1,2})\s*$/);
  if (full) {
    const ivs = full.slice(2).map(Number);
    return { name: full[1], ivs: ivs.every((n) => n <= 15) ? ivs : null };
  }
  // Halfway through typing the IVs: leave the numbers out of the name.
  return { name: text.replace(/[\s,]+\d{1,2}([\s\/,]+\d{0,2})?\s*$/, ''), ivs: null };
}

function search(name) {
  const typed = simplify(name);
  if (!typed) return [];
  const parts = typed.split(' ');
  const score = (p) => (p.words === typed ? 0 : p.words.startsWith(typed) ? 1 : 2);
  return searchList
    .filter((p) => parts.every((part) => p.words.includes(part)))
    .sort((a, b) => score(a) - score(b) || b.released - a.released || a.form - b.form || a.dex - b.dex);
}

function showHits(hits, typedSomething) {
  $('hits').hidden = !hits.length;
  $('hits').replaceChildren(...hits.slice(0, 6).map((hit) => {
    const button = make('button', '', pokemon[hit.id].name);
    if (!hit.released) button.append(make('span', 'small', '  not released yet'));
    button.onclick = () => pickPokemon(hit.id);
    return button;
  }));
  $('no-hits').hidden = hits.length > 0 || !typedSomething;
}

function pickPokemon(id) {
  state.pokemon = id;
  $('find').value = id ? pokemon[id].name : '';
  $('find').blur();
  showHits([], false);
  draw();
}

$('find').onfocus = (event) => event.target.select();
$('find').oninput = (event) => {
  const { name, ivs } = readQuery(event.target.value);
  const hits = search(name);
  if (ivs) {
    setIvs(ivs);
    if (hits.length) state.pokemon = hits[0].id;
  }
  if (!event.target.value.trim()) state.pokemon = '';
  // With all three IVs typed, the first match is picked, so the list can close.
  showHits(ivs ? [] : hits, simplify(name).length > 1 && !hits.length);
  draw();
};
$('find').onkeydown = (event) => {
  if (event.key !== 'Enter') return;
  const [first] = search(readQuery(event.target.value).name);
  if (first) pickPokemon(first.id);
};
$('clear').onclick = () => pickPokemon('');  // keeps the IVs

/* ------------------------------------------------------------ IV bars */

const bars = [];

function buildIvBars() {
  STAT_NAMES.forEach((name, i) => {
    const typed = make('input');
    Object.assign(typed, { type: 'text', inputMode: 'numeric', maxLength: 2, autocomplete: 'off', value: '0' });
    typed.setAttribute('aria-label', `Type ${name} IV`);
    typed.onfocus = () => typed.select();
    typed.oninput = () => {
      typed.value = typed.value.replace(/\D/g, '');
      if (typed.value) setIv(i, Number(typed.value));
    };
    typed.onblur = () => setIv(i, state.ivs[i]);  // an empty box goes back to the last number

    const slider = make('input');
    Object.assign(slider, { type: 'range', min: 0, max: 15, step: 1, value: 0 });
    slider.setAttribute('aria-label', `${name} IV`);
    slider.oninput = () => setIv(i, Number(slider.value));

    const minus = make('button', '', '−');
    minus.setAttribute('aria-label', `Lower ${name}`);
    minus.onclick = () => setIv(i, state.ivs[i] - 1);
    const plus = make('button', '', '+');
    plus.setAttribute('aria-label', `Raise ${name}`);
    plus.onclick = () => setIv(i, state.ivs[i] + 1);

    const blocks = make('div', 'blocks', ...Array.from({ length: 15 }, () => make('span')));
    blocks.setAttribute('aria-hidden', 'true');
    $('ivs').append(make('div', 'iv-row', make('label', '', name, typed), minus, make('div', 'bar', blocks, slider), plus));
    bars.push({ typed, slider, blocks });
  });
}

function setIv(i, value) {
  const ivs = [...state.ivs];
  ivs[i] = value;
  setIvs(ivs);
  draw();
}

function setIvs(ivs) {
  state.ivs = ivs.map((n) => Math.min(15, Math.max(0, n)));
  bars.forEach(({ typed, slider, blocks }, i) => {
    typed.value = state.ivs[i];
    slider.value = state.ivs[i];
    [...blocks.children].forEach((block, n) => block.classList.toggle('on', n < state.ivs[i]));
    blocks.classList.toggle('full', state.ivs[i] === 15);  // a full bar turns red, like the game's appraisal
  });
}

/* ------------------------------------------------------------ results */

// The whole evolution line, starting from its first stage.
function familyOf(id) {
  let first = id;
  const seen = new Set([id]);
  while (pokemon[pokemon[first].parent] && !seen.has(pokemon[first].parent)) {
    first = pokemon[first].parent;
    seen.add(first);
  }
  const family = [first];
  for (const member of family) {  // the list grows while we go through it
    for (const next of pokemon[member].evolutions) {
      if (pokemon[next] && !family.includes(next)) family.push(next);
    }
  }
  if (!family.includes(id)) family.push(id);  // Mega forms sit outside the line
  return family;
}

// Too weak means it can't reach 80% of the cap, or 2,500 CP with no cap.
function tooWeak(id, league) {
  const needed = league.cp === NO_LIMIT ? 2500 : league.cp * 0.8;
  const most = IV.cp(pokemon[id].stats, [15, 15, 15], IV.MAX_LEVEL);
  return most < needed ? `too weak, max ${comma(most)} CP` : '';
}

// A small note under the name when something about this row needs saying.
function rowNote(id, league) {
  if (!pokemon[id].released) return 'Not released yet';
  const list = ranked[league.id];
  const special = isCup(league.id) || /_(mega|primal)/.test(id);
  return list && special && !list.has(id) ? 'Not in PvPoke’s list' : '';
}

// Draws whichever screen is showing. rankings.js has the Rankings one, events.js the Events one.
function draw() {
  if (!leagues.length) return;
  if (state.screen === 'rankings') drawRankings();
  else if (state.screen === 'events') drawEvents();
  else drawIvCheck();
}

function drawIvCheck() {
  $('clear').hidden = !state.pokemon && !$('find').value;
  if (!state.pokemon) {
    $('results').replaceChildren(make('p', 'card note', 'Search for a Pokémon to see how its IVs rank.'));
    return;
  }
  const league = currentLeague();
  const cap = league.cp === NO_LIMIT ? Infinity : league.cp;
  const family = familyOf(state.pokemon);
  // If the selected one is too weak, show details for the first that isn't.
  const shown = tooWeak(state.pokemon, league) ? family.find((id) => !tooWeak(id, league)) : state.pokemon;

  const parts = [drawFamily(family, shown, league, cap)];
  if (shown) parts.push(drawStats(shown, cap), drawSpreads(shown, cap));
  $('results').replaceChildren(...parts);
}

function drawFamily(family, shown, league, cap) {
  const card = make('div', 'card', make('div', 'family head',
    make('span', '', league.name), make('span', 'right', 'IV rank'), make('span', 'right', 'Level'), make('span', 'right', 'CP')));

  for (const id of family) {
    const row = make('button', 'family');
    const name = make('span', '', pokemon[id].name);
    const note = rowNote(id, league);
    if (note) name.append(make('span', 'small', note));
    row.append(name);

    const weak = tooWeak(id, league);
    if (weak) {
      row.classList.add('weak');
      row.append(make('span', 'why right', weak));
    } else {
      const mine = IV.find(pokemon[id].stats, cap, state.ivs);
      row.append(
        make('span', `rank right ${rankTier(mine.rank)}`, `#${comma(mine.rank)}`),
        make('span', 'level right', String(mine.level)),
        make('span', 'right', comma(mine.cp)));
    }
    row.setAttribute('aria-pressed', id === shown);
    row.onclick = () => pickPokemon(id);
    card.append(row);
  }
  return card;
}

// Colour classes for how good something is: green for the best, blue for good.
const rankTier = (rank) => (rank <= 10 ? 'top' : rank <= 100 ? 'good' : '');
const scoreTier = (score) => (score >= 90 ? 'top' : score >= 80 ? 'good' : '');

const typeName = (type) => type[0].toUpperCase() + type.slice(1);

// A Pokemon's picture, from PokeMiners' copy of the game's own images on GitHub.
// Files are named by Pokedex number, plus a form for some: pm26.fALOLA.icon.png
// is Alolan Raichu. The form is guessed from PvPoke's id, so if that file
// doesn't exist the plain Pokemon is used, and if that fails too, a blank.
const PICTURES = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon/Addressable%20Assets';
const FORM_NAMES = { alolan: 'ALOLA', galarian: 'GALARIAN', hisuian: 'HISUIAN', paldean: 'PALDEA' };

function picture(id, className) {
  const p = pokemon[id];
  const img = make('img', className);
  img.alt = '';
  img.loading = 'lazy';
  if (!p || !p.dex) { img.classList.add('missing'); return img; }
  // A shadow looks the same as the normal form. "_xl" and similar are PvPoke's own notes.
  const form = id.replace(/_shadow$/, '').split('_').slice(1).join('_');
  const plain = `${PICTURES}/pm${p.dex}.icon.png`;
  const tries = form ? [`${PICTURES}/pm${p.dex}.f${FORM_NAMES[form] || form.toUpperCase()}.icon.png`, plain] : [plain];
  img.src = tries.shift();
  img.onerror = () => {
    if (tries.length) img.src = tries.shift();
    else img.classList.add('missing');  // PokeMiners has no picture for a few, like Mimikyu
  };
  return img;
}

// A coloured label with a type's name in it.
function typeChip(type) {
  const chip = make('span', 'type', typeName(type));
  chip.style.background = TYPE_COLORS[type];
  if (DARK_TEXT.includes(type)) chip.style.color = '#14202E';
  return chip;
}

// Your stats at your best level for the league, next to rank 1's and the
// spread with the most Attack. Attack decides CMP (Charge Move Priority): when
// both Pokemon throw a charged move on the same turn, the higher Attack goes first.
function drawStats(id, cap) {
  const p = pokemon[id];
  const table = IV.table(p.stats, cap);
  const mine = IV.find(p.stats, cap, state.ivs);
  const top = topAttack(p.stats, cap);
  const builds = [['Yours', mine], ['Rank 1', table[0]], ['Top Atk', top]]
    .map(([name, row]) => ({ name, row, stats: IV.statsAt(p.stats, row.ivs, row.level) }));

  const title = make('div', 'title', picture(id, 'title-pic'), make('h2', '', `${p.name} stats`), ...p.types.map(typeChip));
  const card = make('div', 'card stats', title,
    make('p', 'small', `Each at its highest level under ${cap === Infinity ? 'level 50' : `${comma(cap)} CP`}.`),
    make('div', 'stat head', make('span'), ...builds.map((b) => make('span', 'right', b.name))));

  const line = (name, values, className = '') => card.append(make('div', `stat ${className}`,
    make('span', '', name), ...values.map((value, i) => make(i === 0 ? 'b' : 'span', 'right', value))));
  line('IVs', builds.map((b) => b.row.ivs.join('/')));
  line('Level', builds.map((b) => String(b.row.level)));
  line('CP', builds.map((b) => comma(b.row.cp)));
  line('Attack', builds.map((b) => b.stats[0].toFixed(2)), 'attack');
  line('Defense', builds.map((b) => b.stats[1].toFixed(2)));
  line('HP', builds.map((b) => String(b.stats[2])));
  line('Stat product', builds.map((b) => `${b.row.percent.toFixed(1)}%`));

  card.append(make('div', 'cmp', make('b', 'block', 'CMP'),
    make('p', '', cmpLine(builds[0].stats[0], builds[1].stats[0], 'rank 1')),
    make('p', '', mine === top || builds[0].stats[0] >= builds[2].stats[0] - 1e-9
      ? 'Yours has the highest Attack any IVs can reach here.'
      : cmpLine(builds[0].stats[0], builds[2].stats[0], `the top Attack spread, ${top.ivs.join('/')}`))));
  return card;
}

// Who goes first when both throw a charged move on the same turn.
function cmpLine(yours, theirs, who) {
  const gap = Math.abs(yours - theirs).toFixed(2);
  if (Math.abs(yours - theirs) < 1e-9) return `Same Attack as ${who}: a CMP tie between you is a coin flip.`;
  if (yours > theirs) return `You win CMP against ${who}: your Attack is ${gap} higher.`;
  return `You lose CMP to ${who}: its Attack is ${gap} higher.`;
}

// The spread with the most Attack at its best level, the best stat product
// breaking any tie. Worked out once per Pokemon and league.
const topSaved = {};
function topAttack(base, cap) {
  const key = `${base}|${cap}`;
  if (!topSaved[key]) {
    let best = null;
    let bestAttack = -1;
    for (const row of IV.table(base, cap)) {  // already best stat product first
      const attack = IV.statsAt(base, row.ivs, row.level)[0];
      if (attack > bestAttack + 1e-9) { best = row; bestAttack = attack; }
    }
    topSaved[key] = best;
  }
  return topSaved[key];
}

function drawSpreads(id, cap) {
  const base = pokemon[id].stats;
  const mine = IV.find(base, cap, state.ivs);
  const best = IV.table(base, cap).slice(0, state.showMore ? 25 : 10);
  const rows = best.includes(mine) ? best : [mine, ...best];  // yours is always in view

  const card = make('div', 'card spreads', make('h2', '', `Best ${pokemon[id].name} IVs`), make('div', 'spread head',
    make('span', '', 'Rank'), make('span', '', 'IVs'), make('span', 'right', 'Level'), make('span', 'right', 'CP'), make('span', 'right', 'vs #1')));
  for (const row of rows) {
    card.append(make('div', `spread${row === mine ? ' mine' : ''}`,
      make('span', '', `#${comma(row.rank)}`), make('span', '', row.ivs.join(' / ')), make('span', 'right', String(row.level)),
      make('span', 'right', comma(row.cp)), make('span', 'right', `${row.percent.toFixed(1)}%`)));
  }
  const more = make('button', 'more', state.showMore ? 'Show top 10' : 'Show top 25');
  more.onclick = () => { state.showMore = !state.showMore; draw(); };
  card.append(more);
  return card;
}

// Waits for every script on the page, so rankings.js is ready before anything draws.
document.addEventListener('DOMContentLoaded', start);
