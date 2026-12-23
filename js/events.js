/*
  events.js - the Events screen: Pokemon GO events and current raid bosses,
  like Leek Duck's Events and Raid Bosses pages.

  The data comes from ScrapedDuck, a free project that reads Leek Duck's pages
  and saves them as data files on GitHub. GitHub lets any site read those
  files, so the app fetches them fresh each time it opens, with no nightly job.

  It uses what app.js sets up: state, pokemon, rankings, make(), draw(), and
  showPokemon() from rankings.js for opening a raid boss's Rankings page.
*/
const SCRAPED_DUCK = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data';
const RAID_LEAGUES = [['all-1500', 'Great'], ['all-2500', 'Ultra'], ['all-10000', 'Master']];

// null until loaded. Each list is loaded once per visit to the app.
const happenings = { events: null, raids: null, failed: false, asked: false };

async function loadEvents() {
  if (happenings.asked) return;
  happenings.asked = true;
  const get = async (file) => {
    const response = await fetch(`${SCRAPED_DUCK}/${file}`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    return response.json();
  };
  try {
    [happenings.events, happenings.raids] = await Promise.all([get('events.min.json'), get('raids.min.json')]);
  } catch (problem) {
    console.error(problem);
    happenings.failed = true;
  }
  if (state.screen === 'events') draw();
  // The raid list shows each boss's PvP rank, so the three open leagues are needed.
  await Promise.all(RAID_LEAGUES.map(([id]) => loadRankings(id)));
  if (state.screen === 'events') draw();
}

/* ------------------------------------------------------------ drawing */

function drawEvents() {
  loadEvents();
  for (const button of $('event-views').children) button.setAttribute('aria-pressed', button.dataset.view === state.eventsView);
  const body = $('events-body');
  if (happenings.failed) {
    body.replaceChildren(make('p', 'card note', 'Events and raids didn’t load. Check your connection and reload the page. If that doesn’t help, ScrapedDuck, where they come from, may be down.'));
  } else if (!happenings.events) {
    body.replaceChildren(make('p', 'card note', 'Loading…'));
  } else if (state.eventsView === 'raids') {
    body.replaceChildren(...drawRaids());
  } else {
    body.replaceChildren(...drawEventList());
  }
}

$('event-views').onclick = (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  state.eventsView = button.dataset.view;
  draw();
  window.scrollTo(0, 0);
};

/* ------------------------------------------------------------ events */

// Leek Duck gives most times without a time zone, meaning local time wherever
// you are, like in-game events. JavaScript reads those as local time too.
// Times ending in Z are the same moment everywhere.
const when = (text) => (text ? new Date(text) : null);

function drawEventList() {
  const now = new Date();
  const list = happenings.events
    .map((event) => ({ ...event, from: when(event.start), to: when(event.end) }))
    .filter((event) => !event.to || event.to > now);  // ended ones are left out

  const current = list.filter((event) => !event.from || event.from <= now)
    .sort((a, b) => (a.to || Infinity) - (b.to || Infinity));  // ending soonest first
  const coming = list.filter((event) => event.from && event.from > now)
    .sort((a, b) => a.from - b.from);  // starting soonest first

  const parts = [];
  if (current.length) parts.push(make('h2', 'group', 'Happening now'), ...current.map((event) => eventCard(event, now)));
  if (coming.length) parts.push(make('h2', 'group', 'Coming up'), ...coming.map((event) => eventCard(event, now)));
  if (!parts.length) parts.push(make('p', 'card note', 'No current or upcoming events are listed.'));
  return parts;
}

// Colours for the kinds of event, so they're easy to tell apart at a glance.
const EVENT_COLORS = {
  'community-day': '#16A34A', 'pokemon-spotlight-hour': '#EA580C', 'go-battle-league': '#7C3AED',
  'raid-hour': '#DC2626', 'raid-day': '#DC2626', 'raid-battles': '#DC2626', 'raid-weekend': '#DC2626', 'elite-raids': '#DC2626',
  'max-mondays': '#C026D3', 'max-battles': '#C026D3', 'research': '#0891B2', 'timed-research': '#0891B2',
  'special-research': '#0891B2', 'pokemon-go-tour': '#1D4ED8', 'event': '#1D4ED8', 'season': '#475569',
};

function eventCard(event, now) {
  const open = state.openEvent === event.eventID;
  const picture = make('img', 'event-pic');
  picture.src = event.image;
  picture.alt = '';
  picture.loading = 'lazy';

  const kind = make('span', 'event-kind', event.heading);
  kind.style.color = EVENT_COLORS[event.eventType] || '#475569';
  const head = make('button', 'event-head', picture,
    make('span', '', kind, make('b', 'block', event.name), make('span', 'small block', eventTime(event, now))));
  head.setAttribute('aria-expanded', open);
  head.onclick = () => { state.openEvent = open ? '' : event.eventID; draw(); };

  const card = make('div', 'card event', head);
  card.style.borderLeftColor = EVENT_COLORS[event.eventType] || '#475569';
  if (open) card.append(eventDetails(event));
  return card;
}

// "Ends in 2d 4h · Sat, Dec 27, 5:00 PM", or when it starts if it hasn't yet.
function eventTime(event, now) {
  if (!event.from && !event.to) return 'No dates listed';
  const time = dayTime;
  if (event.from && event.from > now) return `Starts in ${countdown(event.from - now)} · ${time(event.from)}`;
  if (event.to) return `Ends in ${countdown(event.to - now)} · ${time(event.to)}`;
  return `Started ${time(event.from)}`;
}

// 200000000 ms -> "2d 7h". Only the two biggest units, as that's enough to plan by.
function countdown(ms) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

// What ScrapedDuck has on the event, plus a link to Leek Duck for the rest.
function eventDetails(event) {
  const extra = event.extraData || {};
  const box = make('div', 'event-details');
  const list = (title, items) => {
    if (items && items.length) box.append(make('h3', '', title), make('ul', '', ...items.map((item) => make('li', '', item))));
  };
  const shiny = (who) => who.name + (who.canBeShiny ? '\u00A0✦' : '');  // a space that won't break

  if (extra.communityday) {
    list('Featured', (extra.communityday.spawns || []).map((who) => who.name));
    list('Bonuses', (extra.communityday.bonuses || []).map((bonus) => bonus.text));
    for (const note of extra.communityday.bonusDisclaimers || []) box.append(make('p', 'small', note));
  }
  if (extra.spotlight) {
    list('Featured', (extra.spotlight.list || [extra.spotlight]).map(shiny));
    if (extra.spotlight.bonus) list('Bonus', [extra.spotlight.bonus]);
  }
  if (extra.raidbattles) list('Raid bosses', (extra.raidbattles.bosses || []).map(shiny));
  if (extra.promocodes) list('Promo codes', extra.promocodes);
  if (!box.children.length) box.append(make('p', 'small', 'Leek Duck has the details for this one.'));

  const link = make('a', 'battle', 'Full details on Leek Duck ↗');
  link.href = event.link;
  link.target = '_blank';
  link.rel = 'noopener';
  box.append(link);
  return box;
}

/* ------------------------------------------------------------ raids */

// Regular raids first, then shadow raids. Shadow bosses usually stay for about
// a month while the others change weekly, so they're easier to read apart.
function drawRaids() {
  if (!happenings.raids.length) return [make('p', 'card note', 'No raid bosses are listed right now.')];
  const isShadowBoss = (boss) => /^shadow\s/i.test(boss.name);
  const regular = happenings.raids.filter((boss) => !isShadowBoss(boss));
  const shadow = happenings.raids.filter(isShadowBoss);

  const parts = [];
  if (regular.length) parts.push(make('h2', 'group', 'Raids'), ...tierCards(regular));
  if (shadow.length) parts.push(make('h2', 'group', 'Shadow raids'), ...tierCards(shadow));
  const coming = comingRaids();
  if (coming.length) parts.push(make('h2', 'group', 'Coming up'), make('div', 'card', ...coming));
  parts.push(make('p', 'small', 'Catch CP is for level 20, or level 25 when weather boosted. ✦ can be shiny. '
    + 'PvP ranks are for the Pokémon you catch: a Mega boss is caught in its normal form. Tap a boss with ranks to open its Rankings page.'));
  return parts;
}

// One card per tier, in the order Leek Duck lists them.
function tierCards(bosses) {
  const tiers = [];
  for (const boss of bosses) {
    let tier = tiers.find((one) => one.name === boss.tier);
    if (!tier) tiers.push(tier = { name: boss.tier, bosses: [] });
    tier.bosses.push(boss);
  }
  return tiers.map((tier) => make('div', 'card', make('h2', 'tier', tier.name), ...tier.bosses.map(raidRow)));
}

function raidRow(boss) {
  const picture = make('img', 'raid-pic');
  picture.src = boss.image;
  picture.alt = '';
  picture.loading = 'lazy';

  const cp = boss.combatPower || {};
  const range = (r) => (r && r.min ? `${comma(r.min)}–${comma(r.max)}` : '–');
  const weather = (boss.boostedWeather || []).map((w) => typeName(w.name.replace(/_/g, ' '))).join(', ');
  const id = caughtAs(boss.name);

  const info = make('span', '',
    make('b', 'block', boss.name + (boss.canBeShiny ? '\u00A0✦' : '')),
    make('span', 'chips', ...(boss.types || []).map((type) => typeChip(type.name))),
    make('span', 'small block', `Catch CP ${range(cp.normal)}, boosted ${range(cp.boosted)}`),
    make('span', 'small block', weather ? `Boosted by ${weather}` : ''));
  const dates = raidDates(boss.name);
  if (dates) info.append(make('span', 'small block raid-dates', dates));
  if (id) info.append(make('span', 'small block pvp-ranks', pvpRanks(id)));

  const row = make(id ? 'button' : 'div', 'raid', picture, info, id ? make('span', 'arrow', '›') : '');
  if (id) row.onclick = () => openRankings(id);
  return row;
}

// "Great #12 · Ultra #140 · Master –". A dash where it isn't ranked.
function pvpRanks(id) {
  if (!RAID_LEAGUES.every(([league]) => rankings[league])) return 'PvP ranks loading…';
  const ranks = RAID_LEAGUES.map(([league]) => rankings[league].findIndex((row) => row.id === id));
  if (ranks.every((at) => at < 0)) return 'Not in PvPoke’s Great, Ultra or Master rankings';
  return RAID_LEAGUES.map(([, name], i) => `${name} ${ranks[i] >= 0 ? `#${comma(ranks[i] + 1)}` : '–'}`).join(' · ');
}

// The PvPoke id of what a raid boss is caught as, or '' if it can't be matched.
// "Shadow Dialga" is caught as a shadow, "Mega Glalie" as a normal Glalie, and
// "Dedenne wearing Holiday Attire" is a costume, so a normal Dedenne in PvP.
function caughtAs(name) {
  let rest = name.replace(/\s+wearing\s.*$/i, '');
  const shadow = /^shadow\s/i.test(rest);
  if (/^(mega|primal)\s/i.test(rest)) rest = rest.replace(/^\S+\s+/, '').replace(/\s+[XY]$/, '');  // "Mega Charizard Y" -> "Charizard"
  rest = rest.replace(/^shadow\s+/i, '');
  // Leek Duck writes "Alolan Vulpix" where PvPoke writes "Vulpix (Alolan)".
  rest = rest.replace(/^(Alolan|Galarian|Hisuian|Paldean)\s+(.*)$/, '$2 ($1)');
  const id = raidNames().get(simplify(rest));
  if (!id) return '';
  if (!shadow) return id;
  return pokemon[`${id}_shadow`] ? `${id}_shadow` : '';
}

// Simplified name -> id, for the normal form of every Pokemon. Built once.
let raidNameList = null;
function raidNames() {
  if (!raidNameList) {
    raidNameList = new Map();
    for (const [id, p] of Object.entries(pokemon)) {
      if (!/_(shadow|mega|primal)/.test(id)) raidNameList.set(simplify(p.name), id);
    }
  }
  return raidNameList;
}

// Opens a Pokemon's Rankings page from the raid list, in the league already picked.
function openRankings(id) {
  pickScreen('rankings');
  openPage(id);
}

/* ------------------------------------------------------------ raid dates */

// Leek Duck's raid list has no dates, but its events list has a "Raid Battles"
// event for each 5-star, Mega and shadow legendary rotation, with dates.
// 1-star and 3-star bosses have no event, so they show no dates.
const RAID_RUNS = ['raid-battles', 'elite-raids', 'raid-weekend'];
const RAID_TIMES = [...RAID_RUNS, 'raid-hour', 'raid-day'];

// The bosses an event is for. Shadow events list "Dialga" for Shadow Dialga.
function eventBosses(event) {
  const bosses = ((event.extraData || {}).raidbattles || {}).bosses || [];
  const shadow = /^shadow\s/i.test(event.name);
  return bosses.map((boss) => simplify((shadow ? 'Shadow ' : '') + boss.name));
}

// "Until Mon, Dec 29, 10:00 PM · Raid Hour Wed, Dec 23, 6:00 PM", or '' if none is listed.
function raidDates(name) {
  const now = new Date();
  const who = simplify(name);
  const live = happenings.events.filter((event) => event.end && when(event.end) > now);
  const run = live.find((event) => RAID_RUNS.includes(event.eventType) && eventBosses(event).includes(who)
    && (!event.start || when(event.start) <= now));
  // Raid Hours list no bosses, so they're matched by name, like "Lugia Raid Hour".
  const hour = live.filter((event) => event.eventType === 'raid-hour' && simplify(event.name).split(' raid hour')[0] === who)
    .sort((a, b) => when(a.start) - when(b.start))[0];
  const parts = [];
  if (run) parts.push(`Until ${dayTime(when(run.end))}`);
  if (hour) parts.push(`Raid Hour ${dayTime(when(hour.start))}`);
  return parts.join(' · ');
}

// Raid rotations, Raid Hours and Raid Days that haven't started, soonest first.
function comingRaids() {
  const now = new Date();
  return happenings.events
    .filter((event) => RAID_TIMES.includes(event.eventType) && event.start && when(event.start) > now)
    .sort((a, b) => when(a.start) - when(b.start))
    .map((event) => {
      const kind = make('span', 'event-kind', event.heading);
      kind.style.color = EVENT_COLORS[event.eventType] || '#475569';
      const row = make('a', 'coming', kind, make('b', 'block', event.name), make('span', 'small block', span(when(event.start), when(event.end))));
      row.href = event.link;
      row.target = '_blank';
      row.rel = 'noopener';
      return row;
    });
}

const dayTime = (date) => date.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// "Wed, Dec 30, 6:00 PM – 7:00 PM" within a day, "Tue, Dec 30 – Mon, Jan 5" across days.
function span(from, to) {
  if (!to) return dayTime(from);
  if (from.toDateString() === to.toDateString()) {
    return `${dayTime(from)} – ${to.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }
  const day = (date) => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day(from)} – ${day(to)}`;
}
