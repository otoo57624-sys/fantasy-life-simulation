// KingdomEngine: living politics — stability, crises, diplomacy, war, conquest, secession, discoveries.
import { CULTURE_NAMES, CONTINENTS, CULTURE_EVENTS, DISCOVERIES, FACTIONS, LAWS, MONSTERS, RELIGIONS, WAR_CAUSES } from '../data/lore';
import type { GameState, Government, Kingdom, Person } from './types';
import { addHistory } from './history';
import { atWar, isAlive, killPerson, refreshHeir, succeed } from './lifecycle';
import { clamp, type RNG } from './rng';
import { fullName } from './util';
import { computeNeighbors, hslToHex, rulerCareer, rulerTitle } from './world';

const kname = (g: GameState, id: number) => g.world.kingdoms[id].name;

function transferCells(g: GameState, from: number, to: number, count: number): number {
  const w = g.world;
  const idxs: number[] = [];
  for (let i = 0; i < w.W * w.H; i++) if (w.owner[i] === from) idxs.push(i);
  const isFrontier = (i: number) => {
    const x = i % w.W, y = Math.floor(i / w.W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w.W && ny < w.H && w.owner[ny * w.W + nx] === to) return true; }
    return false;
  };
  let queue = idxs.filter(isFrontier);
  let moved = 0;
  const cap = g.world.settlements[g.world.kingdoms[from].capitalId];
  while (queue.length && moved < count) {
    const next: number[] = [];
    for (const i of queue) {
      if (moved >= count) break;
      if (w.owner[i] !== from) continue;
      if (cap && i === cap.y * w.W + cap.x) continue;
      w.owner[i] = to; moved++;
      const x = i % w.W, y = Math.floor(i / w.W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w.W && ny < w.H && w.owner[ny * w.W + nx] === from) next.push(ny * w.W + nx); }
    }
    queue = next;
  }
  for (const s of w.settlements) if (s.kingdomId === from && w.owner[s.y * w.W + s.x] === to) s.kingdomId = to;
  return moved;
}

export function annex(g: GameState, loser: Kingdom, winner: Kingdom, how: string) {
  const w = g.world;
  for (let i = 0; i < w.owner.length; i++) if (w.owner[i] === loser.id) w.owner[i] = winner.id;
  for (const s of w.settlements) if (s.kingdomId === loser.id) s.kingdomId = winner.id;
  for (const p of Object.values(g.people)) if (p.kingdomId === loser.id) p.kingdomId = winner.id;
  for (const f of w.features) if (f.kingdomId === loser.id) f.kingdomId = winner.id;
  w.wars = w.wars.filter((x) => x.a !== loser.id && x.b !== loser.id);
  w.alliances = w.alliances.filter(([a, b]) => a !== loser.id && b !== loser.id);
  for (const k of w.kingdoms) k.tradePartners = k.tradePartners.filter((x) => x !== loser.id);
  winner.pop += Math.round(loser.pop * 0.85);
  winner.stability = clamp(winner.stability - 4);
  loser.alive = false; loser.crisis = null; loser.pop = 0;
  const cur = loser.rulerLog[loser.rulerLog.length - 1];
  if (cur && cur.to === null) { cur.to = g.year; cur.note = `Realm ${how}.`; }
  addHistory(g, g.year, `${loser.name} ${how} and was absorbed by ${winner.name}. ${loser.dynasty} lost its throne.`, 'kingdom', 4, winner.id);
  computeNeighbors(w);
  const wrs = w.wars.filter((x) => x.a === winner.id || x.b === winner.id);
  if (!wrs.length && winner.crisis?.kind === 'war') winner.crisis = null;
}

/** Find land for a new realm: unclaimed wilds first, otherwise carve it out of the least stable kingdom. */
export function carveRegion(g: GameState, r: RNG, size: number, preferNear?: { x: number; y: number }): { cells: number[]; from: number } | null {
  const w = g.world;
  const wild: number[] = [];
  for (let i = 0; i < w.owner.length; i++) if (w.owner[i] < 0 && w.terrain[i] !== 0 && w.cont[i] >= 0) wild.push(i);
  const bfs = (start: number, test: (i: number) => boolean, n: number) => {
    const seen = new Set<number>([start]); const out: number[] = []; let q = [start];
    while (q.length && out.length < n) {
      const nq: number[] = [];
      for (const i of q) {
        if (!test(i) || out.length >= n) continue;
        out.push(i);
        const x = i % w.W, y = Math.floor(i / w.W);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue; const j = ny * w.W + nx; if (!seen.has(j)) { seen.add(j); nq.push(j); } }
      }
      q = nq;
    }
    return out;
  };
  if (wild.length >= size) {
    let best: number[] = [];
    for (let t = 0; t < 12; t++) {
      const s = preferNear && t === 0 ? wild.reduce((b, c) => (Math.hypot((c % w.W) - preferNear.x, Math.floor(c / w.W) - preferNear.y) < Math.hypot((b % w.W) - preferNear.x, Math.floor(b / w.W) - preferNear.y) ? c : b), wild[0]) : r.pick(wild);
      const c = bfs(s, (i) => w.owner[i] < 0 && w.terrain[i] !== 0, size);
      if (c.length > best.length) best = c;
      if (best.length >= size) break;
    }
    if (best.length >= Math.min(size, 10)) return { cells: best, from: -1 };
  }
  const cands = g.world.kingdoms.filter((k) => k.alive && k.cells > 70 && k.kind !== 'citystate').sort((a, b) => a.stability - b.stability);
  const k = cands[0];
  if (!k) return null;
  const towns = w.settlements.filter((s) => s.kingdomId === k.id && s.id !== k.capitalId);
  if (!towns.length) return null;
  const s = r.pick(towns);
  const cells = bfs(s.y * w.W + s.x, (i) => w.owner[i] === k.id && !(i === w.settlements[k.capitalId].y * w.W + w.settlements[k.capitalId].x), size);
  return cells.length >= 10 ? { cells, from: k.id } : null;
}

export function createKingdomFrom(g: GameState, r: RNG, cells: number[], from: number, ruler: Person, opts: { name?: string; government?: Government; reason: string }): Kingdom {
  const w = g.world;
  const id = w.kingdoms.length;
  const cont = w.cont[cells[0]];
  const cn = CULTURE_NAMES[CONTINENTS[Math.max(0, cont)].culture];
  const name = opts.name ?? (r.pick(cn.pre) + r.pick(cn.ksuf));
  const hue = (id * 137.5 + 20) % 360;
  const color = hslToHex(hue, 52, 52);
  for (const i of cells) w.owner[i] = id;
  // settlements inside
  let setts = w.settlements.filter((s) => cells.includes(s.y * w.W + s.x));
  const gov = opts.government ?? 'monarchy';
  let cx = 0, cy = 0;
  for (const i of cells) { cx += i % w.W; cy += Math.floor(i / w.W); }
  cx = Math.round(cx / cells.length); cy = Math.round(cy / cells.length);
  if (!setts.length) {
    const nearest = cells.reduce((b, c) => (Math.hypot((c % w.W) - cx, Math.floor(c / w.W) - cy) < Math.hypot((b % w.W) - cx, Math.floor(b / w.W) - cy) ? c : b), cells[0]);
    const s = { id: w.settlements.length, name: r.pick(cn.pre) + r.pick(cn.csuf), kind: 'capital' as const, kingdomId: id, x: nearest % w.W, y: Math.floor(nearest / w.W), pop: 4000 };
    w.settlements.push(s); setts = [s];
  }
  const cap = setts.reduce((b, s) => (s.pop > b.pop ? s : b), setts[0]);
  const parent = from >= 0 ? w.kingdoms[from] : null;
  const popShare = parent ? Math.round(parent.pop * Math.min(0.4, cells.length / Math.max(1, parent.cells))) : cells.length * 700;
  if (parent) parent.pop = Math.max(10000, parent.pop - popShare);
  for (const s of setts) { s.kingdomId = id; if (s.id === cap.id) s.kind = 'capital'; else if (s.kind === 'capital') s.kind = 'city'; }
  const dynasty = gov === 'monarchy' || gov === 'empire' || gov === 'citystate' ? `House ${ruler.last}` : `${ruler.last} Faction`;
  const k: Kingdom = {
    id, name, continent: Math.max(0, cont), kind: 'kingdom', government: gov, rulerId: ruler.id, dynasty, heirId: null,
    rulerLog: [{ name: fullName(ruler), title: '', from: g.year, to: null, note: 'Founder.' }], royalIds: [ruler.id],
    pop: Math.max(8000, popShare), wealth: 35, military: 30, stability: 58, reputation: 40, magicLevel: 30, culture: CONTINENTS[Math.max(0, cont)].culture, religion: parent ? parent.religion : RELIGIONS[0].id,
    laws: r.pickN(LAWS, 3), tax: 10, capitalId: cap.id, founded: g.year, story: `${opts.reason} It was founded in YD ${g.year}.`, color, flag: { pattern: r.int(0, 5), c1: color, c2: hslToHex((hue + 180) % 360, 55, 30), symbol: r.int(0, 7) },
    factions: [{ name: 'Founding Companions', power: 60, stance: 'loyal to the throne' }, { name: r.pick(FACTIONS), power: 40, stance: 'cautious' }], crisis: null, tradePartners: [], neighbors: [], alive: true, cx: cap.x, cy: cap.y, cells: cells.length, mainRace: ruler.race,
  };
  w.kingdoms.push(k);
  for (const row of w.opinion) row.push(10);
  w.opinion.push(new Array<number>(id + 1).fill(10));
  w.opinion[id][id] = 0;
  ruler.kingdomId = id; ruler.settlementId = cap.id; ruler.cls = 'royal'; ruler.royalOf = id;
  ruler.careerId = rulerCareer(k, ruler.gender); ruler.careerLevel = 1; ruler.title = rulerTitle(k, ruler.gender);
  k.rulerLog[0].title = ruler.title;
  for (const p of Object.values(g.people)) if (p.deathYear === null && (p.settlementId === cap.id) && p.id !== ruler.id) p.kingdomId = id;
  computeNeighbors(w);
  refreshHeir(g, k);
  if (parent) {
    w.wars.push({ id: w.nextWarId++, a: from, b: id, start: g.year, cause: 'a war of independence', score: -10 });
    w.opinion[from][id] = w.opinion[id][from] = -80;
    parent.crisis = { kind: 'war', until: 9999 }; k.crisis = { kind: 'war', until: 9999 };
  }
  return k;
}

function startCrisis(g: GameState, r: RNG, k: Kingdom) {
  const kinds: [NonNullable<Kingdom['crisis']>['kind'], number][] = [['famine', 3], ['plague', 2], ['rebellion', 2 + (60 - k.stability) / 20], ['disaster', 2]];
  const kind = r.weighted(kinds, (x) => Math.max(0.2, x[1]))![0];
  k.crisis = { kind, until: g.year + r.int(1, 4) };
  const msg = {
    famine: `A terrible famine gripped ${k.name}; granaries emptied and bread riots began.`, plague: `The Grey Fever swept through ${k.name}, emptying whole villages.`,
    rebellion: `Peasants and disaffected lords rose in rebellion across ${k.name}.`, disaster: `A great ${r.pick(['earthquake', 'flood', 'wildfire', 'storm-surge', 'ley-fire'])} devastated ${k.name}.`,
    succession: '', prosperity: '', war: '',
  }[kind];
  addHistory(g, g.year, msg, 'disaster', 3, k.id);
}

function yearlyKingdom(g: GameState, r: RNG, k: Kingdom) {
  const year = g.year;
  let ruler = k.rulerId !== null ? g.people[k.rulerId] : undefined;
  if (!isAlive(ruler)) { succeed(g, r, k, 'unknown causes'); ruler = k.rulerId !== null ? g.people[k.rulerId] : undefined; }
  else refreshHeir(g, k);
  const lead = ruler ? (ruler.attrs.leadership + ruler.attrs.wisdom) / 2 : 45;
  const war = atWar(g, k.id);
  const c = k.crisis;
  if (c && year >= c.until && c.kind !== 'war') { addHistory(g, year, `${k.name} recovered from its ${c.kind === 'prosperity' ? 'golden age' : c.kind}.`, 'kingdom', 1, k.id); k.crisis = null; }
  const cr = k.crisis?.kind;
  k.stability = clamp(k.stability + r.gauss(0, 2.2) + (lead - 50) / 35 + (65 - k.stability) * 0.045 - (k.tax > 24 ? 1 : 0) - (war ? 1.2 : 0) - (cr === 'rebellion' ? 3 : cr === 'succession' ? 2.5 : cr === 'famine' ? 1.5 : 0) + (cr === 'prosperity' ? 1.5 : 0) + k.tradePartners.length * 0.25);
  k.wealth = clamp(k.wealth + r.gauss(0, 2) + (k.stability - 50) / 45 + k.tradePartners.length * 0.5 + (55 - k.wealth) * 0.03 - (war ? 1.8 : 0) - (cr === 'famine' ? 3 : cr === 'disaster' ? 3 : cr === 'plague' ? 1.5 : 0) + (cr === 'prosperity' ? 2.5 : 0));
  k.military = clamp(k.military + r.gauss(0, 1.5) + (k.wealth - 40) / 50 + (55 - k.military) * 0.02 - (war ? 1 : 0));
  let growth = 0.007 * (0.4 + k.stability / 100) * (0.5 + k.wealth / 100) - 0.0015;
  if (cr === 'famine') growth -= 0.02; if (cr === 'plague') growth -= 0.03; if (cr === 'disaster') growth -= 0.01; if (war) growth -= 0.006; if (cr === 'prosperity') growth += 0.01;
  k.pop = Math.max(6000, Math.min(4_000_000, Math.round(k.pop * (1 + growth + r.gauss(0, 0.002)))));
  k.reputation = clamp(k.reputation + r.gauss(0, 1.2) + (k.stability - 50) / 80 + (k.wealth - 50) / 120);
  k.magicLevel = clamp(k.magicLevel + r.gauss(0, 1));
  for (const f of k.factions) f.power = clamp(f.power + r.gauss(0, 2.5), 5, 80);
  if (!k.crisis && r.chance(0.011 + Math.max(0, 55 - k.stability) / 1100)) startCrisis(g, r, k);
  else if (!k.crisis && k.stability > 72 && k.wealth > 68 && r.chance(0.025)) { k.crisis = { kind: 'prosperity', until: year + r.int(3, 8) }; addHistory(g, year, `A golden age dawned in ${k.name}: trade boomed and the arts flourished.`, 'culture', 2, k.id); }
  if (r.chance(0.06) && ruler) {
    if (ruler.traits.includes('greedy') || ruler.traits.includes('ruthless')) k.tax = clamp(k.tax + 1, 3, 40);
    else if (ruler.traits.includes('kind') || ruler.traits.includes('compassionate')) k.tax = clamp(k.tax - 1, 3, 40);
    else k.tax = clamp(k.tax + r.pick([-1, 0, 1]), 3, 40);
  }
  if (r.chance(0.014)) {
    const law = r.pick(LAWS);
    if (!k.laws.includes(law)) {
      const out = k.laws.length > 2 ? r.int(0, k.laws.length - 1) : -1;
      if (out >= 0) k.laws.splice(out, 1);
      k.laws.push(law);
      addHistory(g, year, `${k.name} enacted a new law: "${law}".`, 'kingdom', 1, k.id);
    }
  }
  if (r.chance(0.008)) {
    const rel = r.pick(RELIGIONS);
    if (rel.id !== k.religion) { k.religion = rel.id; addHistory(g, year, `A religious reformation turned ${k.name} toward ${rel.name}.`, 'culture', 2, k.id); }
  }
  // upheaval
  if (k.stability < 16 && r.chance(0.18)) {
    if (k.cells >= 70 && g.world.kingdoms.length < 34 && r.chance(0.5)) secede(g, r, k);
    else revolution(g, r, k);
  }
}

function revolution(g: GameState, r: RNG, k: Kingdom) {
  const old = k.government;
  const options: Government[] = (['monarchy', 'republic', 'oligarchy', 'theocracy', 'magocracy', 'tribal'] as Government[]).filter((x) => x !== old && !(k.kind === 'empire'));
  if (!options.length) { k.stability = clamp(k.stability + 20); addHistory(g, g.year, `A coup shook ${k.name}, but the throne held.`, 'kingdom', 2, k.id); return; }
  k.government = r.pick(options);
  k.stability = clamp(40 + r.int(0, 15));
  k.crisis = null;
  succeed(g, r, k, 'revolution', true);
  addHistory(g, g.year, `Revolution in ${k.name}! The ${old} fell and a ${k.government} was proclaimed.`, 'kingdom', 4, k.id);
}

function secede(g: GameState, r: RNG, k: Kingdom) {
  const reg = carveRegion(g, r, Math.max(14, Math.floor(k.cells * 0.3)));
  if (!reg || reg.from !== k.id) { revolution(g, r, k); return; }
  const pool = Object.values(g.people).filter((p) => isAlive(p) && p.kingdomId === k.id && p.notable && p.id !== k.rulerId && p.royalOf !== k.id);
  const leader = pool.length ? r.pick(pool) : null;
  if (!leader) { revolution(g, r, k); return; }
  const nk = createKingdomFrom(g, r, reg.cells, k.id, leader, { government: r.pick(['republic', 'monarchy', 'oligarchy']), reason: `Rebels led by ${fullName(leader)} broke away from ${k.name}.` });
  k.stability = clamp(k.stability + 12);
  addHistory(g, g.year, `${nk.name} declared independence from ${k.name} under ${leader.first} ${leader.last}.`, 'kingdom', 4, nk.id);
}

function diplomacy(g: GameState, r: RNG) {
  const w = g.world;
  const ks = w.kingdoms.filter((k) => k.alive);
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const i = ks[a].id, j = ks[b].id;
    const allied = w.alliances.some(([x, y]) => (x === i && y === j) || (x === j && y === i));
    const trade = ks[a].tradePartners.includes(j);
    const warring = w.wars.some((x) => (x.a === i && x.b === j) || (x.a === j && x.b === i));
    let o = w.opinion[i][j];
    o += r.gauss(0, 2.4) + (trade ? 1.2 : 0) + (allied ? 1 : 0) - (warring ? 2 : 0) + (ks[a].religion === ks[b].religion ? 0.3 : -0.1) - o * 0.035;
    if (ks[a].neighbors.includes(j) && !allied) o -= 0.3;
    o = clamp(o, -100, 100);
    w.opinion[i][j] = w.opinion[j][i] = o;
    if (!allied && o > 55 && r.chance(0.05) && w.alliances.filter(([x, y]) => x === i || y === i || x === j || y === j).length < 5) {
      w.alliances.push([i, j]);
      addHistory(g, g.year, `${ks[a].name} and ${ks[b].name} formed an alliance.`, 'alliance', 2, i);
    } else if (allied && o < 18 && r.chance(0.3)) {
      w.alliances = w.alliances.filter(([x, y]) => !((x === i && y === j) || (x === j && y === i)));
      addHistory(g, g.year, `The alliance between ${ks[a].name} and ${ks[b].name} collapsed.`, 'alliance', 2, i);
    }
    if (!trade && o > 25 && ks[a].tradePartners.length < 4 && ks[b].tradePartners.length < 4 && r.chance(0.06)) {
      ks[a].tradePartners.push(j); ks[b].tradePartners.push(i);
      if (r.chance(0.4)) addHistory(g, g.year, `${ks[a].name} and ${ks[b].name} signed a trade treaty.`, 'economy', 1, i);
    } else if (trade && o < -15) {
      ks[a].tradePartners = ks[a].tradePartners.filter((x) => x !== j); ks[b].tradePartners = ks[b].tradePartners.filter((x) => x !== i);
    }
  }
}

export function declareWar(g: GameState, a: number, b: number, cause: string) {
  const w = g.world;
  if (a === b || w.wars.some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))) return;
  w.wars.push({ id: w.nextWarId++, a, b, start: g.year, cause, score: 0 });
  w.opinion[a][b] = w.opinion[b][a] = Math.min(w.opinion[a][b], -60);
  for (const id of [a, b]) w.kingdoms[id].crisis = { kind: 'war', until: 9999 };
  addHistory(g, g.year, `${kname(g, a)} declared war on ${kname(g, b)} over ${cause}.`, 'war', 3, a);
}
export function makePeace(g: GameState, warId: number, text: string) {
  const w = g.world;
  const war = w.wars.find((x) => x.id === warId);
  if (!war) return;
  w.wars = w.wars.filter((x) => x.id !== warId);
  w.opinion[war.a][war.b] = w.opinion[war.b][war.a] = -15;
  for (const id of [war.a, war.b]) { const k = w.kingdoms[id]; if (k.crisis?.kind === 'war' && !w.wars.some((x) => x.a === id || x.b === id)) k.crisis = null; }
  addHistory(g, g.year, text, 'peace', 3, war.a);
}

function wars(g: GameState, r: RNG) {
  const w = g.world;
  const ks = w.kingdoms.filter((k) => k.alive);
  // outbreaks
  for (const k of ks) {
    if (atWar(g, k.id) || k.stability < 35 || !r.chance(0.011 + k.military / 9000 + (k.government === 'tribal' ? 0.006 : 0) + (k.government === 'empire' ? 0.005 : 0))) continue;
    const targets = k.neighbors.map((n) => w.kingdoms[n]).filter((n) => n.alive && !w.alliances.some(([x, y]) => (x === k.id && y === n.id) || (x === n.id && y === k.id)) && !atWar(g, n.id));
    if (!targets.length) continue;
    const t = r.weighted(targets, (n) => Math.max(0.1, 60 - w.opinion[k.id][n.id] + (k.military - n.military)));
    if (!t) continue;
    declareWar(g, k.id, t.id, r.pick(WAR_CAUSES));
    // allies
    for (const [x, y] of w.alliances) {
      const ally = x === k.id ? y : y === k.id ? x : -1;
      const defAlly = x === t.id ? y : y === t.id ? x : -1;
      if (ally >= 0 && w.kingdoms[ally].alive && r.chance(0.5) && !atWar(g, ally)) declareWar(g, ally, t.id, 'honoring an alliance');
      if (defAlly >= 0 && w.kingdoms[defAlly].alive && r.chance(0.5) && !atWar(g, defAlly)) declareWar(g, defAlly, k.id, 'honoring an alliance');
    }
  }
  // resolve
  for (const war of [...w.wars]) {
    const A = w.kingdoms[war.a], B = w.kingdoms[war.b];
    if (!A.alive || !B.alive) { w.wars = w.wars.filter((x) => x.id !== war.id); continue; }
    const sa = A.military * (0.6 + A.wealth / 200) * (0.6 + A.stability / 250);
    const sb = B.military * (0.6 + B.wealth / 200) * (0.6 + B.stability / 250);
    war.score = clamp(war.score + (sa - sb) / 8 + r.gauss(0, 7), -100, 100);
    for (const k of [A, B]) {
      k.military = clamp(k.military - r.float(0.5, 2.4)); k.wealth = clamp(k.wealth - r.float(0.3, 1.5)); k.stability = clamp(k.stability - r.float(0.2, 1.4));
      k.pop = Math.round(k.pop * (1 - r.float(0.002, 0.012)));
    }
    if (r.chance(0.035)) {
      const victims = Object.values(g.people).filter((p) => isAlive(p) && (p.kingdomId === A.id || p.kingdomId === B.id) && p.notable && p.id !== g.playerId && (p.careerId === 'general' || p.careerId === 'knight' || p.royalOf !== undefined) && p.attrs.strength > 30);
      if (victims.length) { const v = r.pick(victims); killPerson(g, r, v, 'wounds taken in battle'); addHistory(g, g.year, `${fullName(v)} of ${kname(g, v.kingdomId)} fell in the war between ${A.name} and ${B.name}.`, 'war', 2, v.kingdomId); }
    }
    const dur = g.year - war.start;
    const decisive = Math.abs(war.score) >= 75;
    if (decisive || (dur >= 2 && r.chance(0.1 + dur * 0.045)) || A.military < 8 || B.military < 8) {
      const winner = war.score >= 0 ? A : B, loser = war.score >= 0 ? B : A;
      if (decisive || Math.abs(war.score) > 40) {
        const frac = r.float(0.1, 0.3);
        const moved = transferCells(g, loser.id, winner.id, Math.max(3, Math.round(loser.cells * frac)));
        const capCell = w.settlements[loser.capitalId];
        const capLost = capCell && w.owner[capCell.y * w.W + capCell.x] !== loser.id;
        computeNeighbors(w);
        if (capLost || loser.cells < 22 || loser.kind === 'citystate' && r.chance(0.5)) { annex(g, loser, winner, 'was conquered'); }
        else {
          winner.reputation = clamp(winner.reputation + 3); loser.stability = clamp(loser.stability - 8);
          makePeace(g, war.id, `${winner.name} defeated ${loser.name} and seized ${moved} leagues of territory in the Treaty of ${w.settlements[winner.capitalId].name}.`);
        }
      } else {
        makePeace(g, war.id, `${A.name} and ${B.name} agreed to a weary peace after ${dur} years of war.`);
      }
    }
  }
}

function worldEvents(g: GameState, r: RNG) {
  const ks = g.world.kingdoms.filter((k) => k.alive);
  if (!ks.length) return;
  if (r.chance(0.3)) { const k = r.pick(ks); addHistory(g, g.year, r.pick(CULTURE_EVENTS).replace('{k}', k.name), 'culture', 1, k.id); k.reputation = clamp(k.reputation + 1.5); }
  if (r.chance(0.16)) {
    const k = r.pick(ks);
    addHistory(g, g.year, r.pick(DISCOVERIES).replace('{k}', k.name), 'discovery', 2, k.id);
    k.wealth = clamp(k.wealth + 2); k.magicLevel = clamp(k.magicLevel + 2);
    g.world.magicEra = Math.round((g.world.magicEra + 0.1) * 10) / 10;
  }
  if (r.chance(0.035)) {
    const m = r.pick(MONSTERS.filter((x) => x.rarity === 'legendary' || x.rarity === 'rare'));
    const k = r.pick(ks);
    addHistory(g, g.year, `A ${m.name} was sighted near ${k.name}; hunters and heroes gathered to answer the threat.`, 'legend', 2, k.id);
    if (r.chance(0.3)) k.stability = clamp(k.stability - 3);
  }
  if (r.chance(0.01)) {
    const k = r.pick(ks);
    addHistory(g, g.year, `An ancient ruin was uncovered beneath ${k.name}, stirring scholars across Etheria.`, 'discovery', 3, k.id);
  }
}

export function simulateKingdoms(g: GameState, r: RNG) {
  for (const k of g.world.kingdoms) if (k.alive) yearlyKingdom(g, r, k);
  diplomacy(g, r);
  wars(g, r);
  worldEvents(g, r);
  if (g.year % 4 === 0) computeNeighbors(g.world);
}
