// WorldEngine: procedural generation of the world of Etheria (terrain, polities, settlements, landmarks).
import { RACE_DEFS } from '../data/races';
import { ANCIENT_HISTORY, CONTINENTS, CULTURE_NAMES, FACTIONS, LAWS, RELIGIONS } from '../data/lore';
import { RACES, type CareerId, type Feature, type FeatureKind, type GameState, type Government, type Kingdom, type Person, type RaceId, type Settlement, type World } from './types';
import { createPerson, makeName } from './character';
import { addHistory } from './history';
import { marry, makeChild } from './family';
import { RNG, clamp } from './rng';

export const MAP_W = 96;
export const MAP_H = 56;

function hash2(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), d = hash2(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x: number, y: number, s: number) {
  return vnoise(x / 8, y / 8, s) * 0.55 + vnoise(x / 4, y / 4, s + 7) * 0.3 + vnoise(x / 2, y / 2, s + 13) * 0.15;
}
export function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return `#${f(0)}${f(8)}${f(4)}`;
}

const BLOBS: { cx: number; cy: number; r: number; cont: number }[] = [
  { cx: 25, cy: 16, r: 17, cont: 0 }, { cx: 71, cy: 15, r: 17, cont: 1 }, { cx: 69, cy: 42, r: 14, cont: 2 }, { cx: 23, cy: 41, r: 14, cont: 3 },
  { cx: 47, cy: 28, r: 6, cont: 4 }, { cx: 47, cy: 50, r: 4, cont: 4 }, { cx: 5, cy: 27, r: 3.5, cont: 4 }, { cx: 91, cy: 30, r: 3.5, cont: 4 }, { cx: 48, cy: 6, r: 3.5, cont: 4 },
];

const FEATURE_NAMES: Record<FeatureKind, string[]> = {
  ruin: ['Ruins of Aurelith', 'Skyfall Citadel', 'The Drowned Vault of Khemri', 'Hall of the Last Hour', 'Vael\'thar Observatory', 'The Broken Orrery', 'Tomb of the Jade Kings', 'Deepking\'s Gate', 'The Fallen Spire'],
  forest: ['The Whispering Verdwood', 'Heartroot Grove', 'Moonlit Thicket', 'The Silver Canopy', 'Eldergreen'],
  mountain: ['Mount Khazrum', 'The Dragon\'s Tooth', 'Skyreach Peaks', 'The Frostcrown', 'Emberspine'],
  desert: ['The Glass Sands', 'Sunscar Waste', 'The Whispering Dunes', 'Saltbone Expanse'],
  island: ['Isle of Tides', 'The Lantern Isle', 'Pearlwatch Atoll', 'Isle of the Sleeping Kraken', 'Gullhaven'],
  underground: ['Deepholm', 'The Hollow Courts', 'Glimmerdeep', 'The Lightless Vaults', 'Sunless Concord'],
  danger: ['The Ashen Badlands', 'The Hollow Marsh', 'The Blighted Reach', 'Wyrmscar Valley', 'The Weeping Glacier', 'The Rotting Fen'],
};
const FEATURE_DESC: Record<FeatureKind, string[]> = {
  ruin: ['Collapsed halls half-buried in moss; guardian constructs still patrol.', 'A silent ruin where clocks reportedly run backwards.', 'Gilded corridors where treasure-hunters vanish.'],
  forest: ['An ancient forest where the trees whisper and wisps lead travelers astray.', 'A grove said to be the last remnant of the first forest.'],
  mountain: ['A towering peak with wyvern nests and ancient mines.', 'A frozen summit where storm-gryphons wheel.'],
  desert: ['An endless sea of dunes with buried tombs.', 'Glass-fused sand left by Aurel sky-fire.'],
  island: ['A small island with lantern-lit coves and old smuggler caches.', 'An island ringed by reefs and sunken statues.'],
  underground: ['A vast underground realm of glowing fungus and hidden cities.', 'A network of lightless tunnels ruled by secretive houses.'],
  danger: ['A lawless, monster-haunted wasteland no kingdom claims.', 'A territory of poisoned fog and restless dead.'],
};

export function generateWorld(r: RNG, seed: number): World {
  const W = MAP_W, H = MAP_H;
  const terrain = new Array<number>(W * H).fill(0);
  const cont = new Array<number>(W * H).fill(-1);
  const sn = seed & 0xffff;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let best = -9, bc = -1, bscore = -9;
      for (const b of BLOBS) {
        const d = Math.hypot((x - b.cx) / 1.12, (y - b.cy) * 1.15) / b.r;
        const sc = 1 - d + (fbm(x, y, sn + b.cont * 31) - 0.5) * 0.85;
        if (sc > best) { best = sc; bc = b.cont; bscore = sc; }
      }
      if (best < 0.14) continue;
      const i = y * W + x;
      cont[i] = bc;
      const m = fbm(x + 100, y + 60, sn + 99) + (bc === 3 ? 0.17 : 0) - (bc === 2 ? 0.17 : 0) + (bc === 4 ? 0.05 : 0);
      const e = bscore + (fbm(x + 40, y + 10, sn + 5) - 0.5) * 0.5;
      const t = y / H;
      let ter = 1;
      if (e > 0.72 && fbm(x, y, sn + 61) > 0.46) ter = 3;
      else if (y < 7 || (y < 13 && e > 0.55)) ter = 5;
      else if (m < 0.4 && t > 0.4) ter = 4;
      else if (m > 0.73 && e < 0.45) ter = 6;
      else if (m > 0.5) ter = 2;
      terrain[i] = ter;
    }
  }
  const continents = CONTINENTS.map((c, id) => ({ id, name: c.name, cx: c.cx, cy: c.cy, r: c.r, desc: c.desc, culture: c.culture }));
  // --- polities
  const plan: { cont: number; kind: Kingdom['kind']; size: number }[] = [];
  const counts: [number, number, number][] = [[4, 1, 0], [4, 0, 0], [3, 1, 0], [3, 0, 0], [0, 0, 3]];
  counts.forEach(([ks, cs, is], c) => {
    for (let i = 0; i < ks; i++) plan.push({ cont: c, kind: (c === 0 || c === 1) && i === 0 ? 'empire' : 'kingdom', size: (c === 0 || c === 1) && i === 0 ? 1.3 : 1 });
    for (let i = 0; i < cs + is; i++) plan.push({ cont: c, kind: 'citystate', size: 0.5 });
  });
  const seeds: { x: number; y: number }[] = [];
  for (const pl of plan) {
    const cells: number[] = [];
    for (let i = 0; i < W * H; i++) if (cont[i] === pl.cont && terrain[i] !== 3) cells.push(i);
    let bestC = cells[0], bestD = -1;
    for (let t = 0; t < 40; t++) {
      const c = r.pick(cells);
      const x = c % W, y = Math.floor(c / W);
      const md = seeds.reduce((m, s) => Math.min(m, Math.hypot(s.x - x, s.y - y)), 99) + (pl.kind === 'citystate' ? 0 : 0);
      // bias away from the continental edge
      let edge = 0;
      for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || terrain[ny * W + nx] === 0) edge++; }
      const score = md - edge * 2.2;
      if (score > bestD) { bestD = score; bestC = c; }
    }
    seeds.push({ x: bestC % W, y: Math.floor(bestC / W) });
  }
  const owner = new Array<number>(W * H).fill(-1);
  const rad = plan.map((p) => 10 * p.size * (p.kind === 'citystate' ? 1.15 : 1));
  for (let i = 0; i < W * H; i++) {
    if (terrain[i] === 0) continue;
    const x = i % W, y = Math.floor(i / W);
    let best = 1e9, bi = -1;
    const nz = fbm(x + 300, y + 200, sn + 77);
    for (let k = 0; k < plan.length; k++) {
      if (plan[k].cont !== cont[i]) continue;
      const d = Math.hypot(x - seeds[k].x, (y - seeds[k].y) * 1.1) / rad[k] + (nz - 0.5) * 0.45;
      if (d < best) { best = d; bi = k; }
    }
    if (bi >= 0 && best < 1.05) owner[i] = bi;
  }
  // --- names
  const usedNames = new Set<string>();
  const uname = (gen: () => string) => { for (let i = 0; i < 40; i++) { const n = gen(); if (!usedNames.has(n)) { usedNames.add(n); return n; } } const n = gen() + ' II'; usedNames.add(n); return n; };
  const govFor = (kind: Kingdom['kind'], cult: string): Government => {
    if (kind === 'empire') return 'empire';
    if (kind === 'citystate') return r.pick(['citystate', 'oligarchy', 'republic']);
    const w: [Government, number][] = [['monarchy', 45], ['republic', 9], ['theocracy', 10], ['oligarchy', 8], ['tribal', cult === 'Valdrathi' ? 22 : 4], ['magocracy', cult === 'Aurelian' ? 9 : 2]];
    return r.weighted(w, (x) => x[1])![0];
  };
  const kingdoms: Kingdom[] = [];
  const settlements: Settlement[] = [];
  const addS = (kid: number, kind: Settlement['kind'], x: number, y: number, pop: number, name: string) => {
    const s: Settlement = { id: settlements.length, name, kind, kingdomId: kid, x, y, pop };
    settlements.push(s);
    return s;
  };
  plan.forEach((pl, id) => {
    const cn = CULTURE_NAMES[CONTINENTS[pl.cont].culture];
    const nm = uname(() => r.pick(cn.pre) + (r.chance(0.35) ? r.pick(cn.kmid) : '') + r.pick(cn.ksuf));
    const cap = seeds[id];
    const ownCells: number[] = [];
    for (let i = 0; i < W * H; i++) if (owner[i] === id) ownCells.push(i);
    const cells = ownCells.length;
    const hue = (id * 137.5 + 20) % 360;
    const color = hslToHex(hue, 52, 52);
    const t = terrain[cap.y * W + cap.x];
    const raceW = (x: RaceId) => {
      const d = RACE_DEFS[x];
      let w = d.weight * (d.homeBiome.includes(t) ? 4 : 1);
      if (x === 'ancient') w = 0;
      if (pl.cont === 3 && (x === 'woodElf' || x === 'beastfolk')) w *= 4;
      if (pl.cont === 0 && (x === 'highElf' || x === 'human')) w *= 2.5;
      if (pl.cont === 2 && (x === 'dragonkin' || x === 'demon' || x === 'celestial')) w *= 4;
      if (pl.cont === 1 && (x === 'dwarf' || x === 'orc')) w *= 3.5;
      if (pl.cont === 4 && (x === 'halfling' || x === 'human' || x === 'beastfolk')) w *= 2;
      return w;
    };
    const mainRace = r.weighted(RACES, raceW) ?? 'human';
    const government = govFor(pl.kind, CONTINENTS[pl.cont].culture);
    const relPool = RELIGIONS.map((x) => x.id);
    const religion = mainRace === 'dwarf' ? 'starforged' : mainRace === 'woodElf' ? 'deeproot' : mainRace === 'dragonkin' ? 'wyrmchoir' : mainRace === 'orc' || mainRace === 'beastfolk' ? 'ancestors' : mainRace === 'celestial' ? 'radiant' : pl.cont === 4 ? 'tide' : r.pick(relPool);
    const fp = r.shuffle([...FACTIONS]).slice(0, 3);
    const fpow = [r.int(30, 50), r.int(20, 35)];
    const factions = fp.map((n, i) => ({ name: n, power: i < 2 ? fpow[i] : Math.max(5, 100 - fpow[0] - fpow[1]), stance: r.pick(['loyal to the throne', 'seeking reform', 'restless', 'seeking influence', 'cautious']) }));
    const k: Kingdom = {
      id, name: nm, continent: pl.cont, kind: pl.kind, government, rulerId: null, dynasty: '', heirId: null, rulerLog: [], royalIds: [],
      pop: Math.round(Math.max(18000, cells * r.int(500, 1300)) * (pl.kind === 'citystate' ? 1.6 : 1)), wealth: r.int(32, 80), military: r.int(22, 78), stability: r.int(48, 86), reputation: r.int(35, 70), magicLevel: r.int(15, 80),
      culture: CONTINENTS[pl.cont].culture, religion, laws: r.pickN(LAWS, 3), tax: r.int(6, 28), capitalId: 0, founded: r.int(-100, 640), story: '', color, flag: { pattern: r.int(0, 5), c1: color, c2: hslToHex((hue + r.pick([150, 180, 210, 30])) % 360, 55, r.pick([30, 78])), symbol: r.int(0, 7) },
      factions, crisis: null, tradePartners: [], neighbors: [], alive: true, cx: cap.x, cy: cap.y, cells, mainRace,
    };
    kingdoms.push(k);
    const capName = uname(() => r.pick(cn.pre) + r.pick(cn.csuf));
    const capS = addS(id, 'capital', cap.x, cap.y, Math.round(k.pop * r.float(0.07, 0.14)), capName);
    k.capitalId = capS.id;
    const placed: { x: number; y: number }[] = [cap];
    const tryPlace = (kind: Settlement['kind'], n: number, minD: number, popF: [number, number]) => {
      for (let q = 0; q < n && ownCells.length; q++) {
        for (let a = 0; a < 25; a++) {
          const c = r.pick(ownCells);
          const x = c % W, y = Math.floor(c / W);
          if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= minD)) {
            placed.push({ x, y });
            const nmS = uname(() => r.pick(cn.pre) + (kind === 'village' ? r.pick(cn.vsuf) : r.pick(cn.csuf)));
            addS(id, kind, x, y, Math.round(k.pop * r.float(popF[0], popF[1])), nmS);
            break;
          }
        }
      }
    };
    const big = pl.kind === 'citystate' ? 0 : 1;
    tryPlace('city', 1 + big + r.int(0, 1), 5, [0.03, 0.07]);
    tryPlace('town', 2 + r.int(0, 1), 3.5, [0.01, 0.03]);
    tryPlace('village', 3 + r.int(0, 3), 2.5, [0.002, 0.008]);
  });
  // neighbors
  const world: World = {
    W, H, terrain, owner, cont, continents, kingdoms, settlements, features: [], wars: [], alliances: [], opinion: [],
    market: { index: { weapon: 1, armor: 1, clothing: 1, potion: 1, material: 1, book: 1, artifact: 1, collectible: 1, quest: 1 }, inflation: 1 }, magicEra: 1, nextWarId: 1,
  };
  computeNeighbors(world);
  const n = kingdoms.length;
  world.opinion = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    let o = r.int(-15, 35);
    if (kingdoms[i].neighbors.includes(j)) o += r.int(-25, 5);
    if (kingdoms[i].religion === kingdoms[j].religion) o += 10;
    if (kingdoms[i].continent === kingdoms[j].continent) o += 4;
    world.opinion[i][j] = world.opinion[j][i] = clamp(o, -90, 90);
  }
  // alliances & wars
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (const j of kingdoms[i].neighbors) if (j > i) pairs.push([i, j]);
  pairs.sort((a, b) => world.opinion[b[0]][b[1]] - world.opinion[a[0]][a[1]]);
  for (const [a, b] of pairs.slice(0, 4)) { world.alliances.push([a, b]); world.opinion[a][b] = world.opinion[b][a] = Math.max(55, world.opinion[a][b]); }
  for (const [a, b] of pairs.slice(-2)) {
    world.wars.push({ id: world.nextWarId++, a, b, start: -r.int(1, 4), cause: 'a disputed border valley', score: r.int(-20, 20) });
    world.opinion[a][b] = world.opinion[b][a] = -70;
    kingdoms[a].crisis = { kind: 'war', until: 9999 }; kingdoms[b].crisis = { kind: 'war', until: 9999 };
  }
  for (const k of kingdoms) k.tradePartners = r.pickN(k.neighbors, Math.min(2, k.neighbors.length)).filter((x) => world.opinion[k.id][x] > -30);
  world.features = generateFeatures(r, world);
  return world;
}

export function computeNeighbors(w: World) {
  const sets = w.kingdoms.map(() => new Set<number>());
  const cnt = w.kingdoms.map(() => 0);
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
    const o = w.owner[y * w.W + x];
    if (o < 0) continue;
    cnt[o]++;
    if (x + 1 < w.W) { const p = w.owner[y * w.W + x + 1]; if (p >= 0 && p !== o) { sets[o].add(p); sets[p].add(o); } }
    if (y + 1 < w.H) { const p = w.owner[(y + 1) * w.W + x]; if (p >= 0 && p !== o) { sets[o].add(p); sets[p].add(o); } }
  }
  w.kingdoms.forEach((k, i) => { k.neighbors = [...sets[i]].filter((j) => w.kingdoms[j].alive); k.cells = cnt[i]; });
}

function generateFeatures(r: RNG, w: World): Feature[] {
  const out: Feature[] = [];
  const used = new Set<string>();
  const cellsOf = (ters: number[], wild?: boolean, cont?: number) => {
    const c: number[] = [];
    for (let i = 0; i < w.W * w.H; i++) if (ters.includes(w.terrain[i]) && (wild === undefined || (w.owner[i] < 0) === wild) && (cont === undefined || w.cont[i] === cont)) c.push(i);
    return c;
  };
  const add = (kind: FeatureKind, ters: number[], count: number, opts: { wild?: boolean; cont?: number; danger: number }) => {
    for (let q = 0; q < count; q++) {
      let pool = cellsOf(ters, opts.wild, opts.cont);
      if (pool.length === 0) pool = cellsOf(ters, undefined, opts.cont);
      if (pool.length === 0) pool = cellsOf([1, 2, 3, 4, 5, 6]);
      let c = r.pick(pool);
      for (let t = 0; t < 12; t++) { const cand = r.pick(pool); const x = cand % w.W, y = Math.floor(cand / w.W); if (out.every((f) => Math.hypot(f.x - x, f.y - y) > 4) && !w.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < 2)) { c = cand; break; } }
      const x = c % w.W, y = Math.floor(c / w.W);
      let name = r.pick(FEATURE_NAMES[kind].filter((n) => !used.has(n)));
      if (!name) name = r.pick(FEATURE_NAMES[kind]) + ' (' + q + ')';
      used.add(name);
      const civ = kind === 'ruin' ? r.pick(['aurel', 'khemri', 'vaelthar', 'drukhar', 'silent']) : kind === 'underground' ? 'drukhar' : undefined;
      out.push({ id: out.length, name, kind, x, y, desc: r.pick(FEATURE_DESC[kind]), danger: clamp(opts.danger + r.int(-1, 1), 1, 5), civ, explored: 0, kingdomId: w.owner[c] });
    }
  };
  add('ruin', [1, 4, 6, 3, 5], 7, { danger: 3 });
  add('forest', [2], 4, { danger: 2 });
  add('mountain', [3], 4, { danger: 4 });
  add('desert', [4], 3, { danger: 3 });
  add('island', [1, 2, 6, 4], 3, { danger: 2, cont: 4 });
  add('underground', [3], 3, { danger: 4 });
  add('danger', [6, 4, 5, 1, 3], 4, { wild: true, danger: 5 });
  return out;
}

export function rulerTitle(k: Kingdom, gender: Person['gender']): string {
  const f = gender === 'female';
  switch (k.government) {
    case 'empire': return f ? 'Empress' : 'Emperor';
    case 'republic': return 'Consul';
    case 'theocracy': return f ? 'Divine Mother' : 'High Pontiff';
    case 'oligarchy': return 'Archon';
    case 'tribal': return 'Warchief';
    case 'magocracy': return 'Archmage-Regent';
    case 'citystate': return f ? 'Lady-Regent' : 'Doge';
    default: return f ? 'Queen' : 'King';
  }
}
export function rulerCareer(k: Kingdom, gender: Person['gender']): CareerId {
  if (k.government === 'empire') return 'emperor';
  return gender === 'female' ? 'queen' : 'king';
}

/** Create rulers, royal families and notable NPCs, and seed the timeline with ancient history. */
export function populateWorld(g: GameState, r: RNG) {
  const cn = (k: Kingdom) => CULTURE_NAMES[k.culture];
  for (const [y, t] of ANCIENT_HISTORY) addHistory(g, y, t, 'legend', 4);
  for (const k of g.world.kingdoms) {
    k.dynasty = 'House ' + makeName(r, k.mainRace, 'male').last;
    const lastName = k.dynasty.replace('House ', '');
    const rs = RACE_DEFS[k.mainRace];
    const ageYears = Math.round(r.int(26, 58) * rs.lifeScale * 0.9);
    const gender = r.chance(0.35) ? 'female' : 'male';
    const ruler = createPerson(g, r, { race: k.mainRace, gender, birthYear: g.year - ageYears, kingdomId: k.id, settlementId: k.capitalId, cls: 'royal', last: lastName, notable: true, careerId: rulerCareer(k, gender), careerLevel: 1, royalOf: k.id });
    ruler.copper = 50000000;
    ruler.traits = Array.from(new Set([...ruler.traits, r.pick(['ambitious', 'kind', 'cautious', 'ruthless', 'charismatic', 'disciplined'] as const)])).slice(0, 3);
    ruler.title = rulerTitle(k, gender);
    k.rulerId = ruler.id;
    k.royalIds = [ruler.id];
    const reign = r.int(2, 24);
    const prev = r.int(2, 4);
    let yr = g.year - reign;
    for (let i = 0; i < prev; i++) {
      const len = r.int(8, 45);
      const pn = makeName(r, k.mainRace, r.chance(0.5) ? 'male' : 'female', lastName);
      k.rulerLog.unshift({ name: `${pn.first} ${pn.last}`, title: rulerTitle(k, 'male'), from: yr - len, to: yr, note: r.pick(['A steady reign.', 'Expanded the kingdom\'s trade.', 'Died in a hunting accident.', 'Overthrown by a rival house.', 'Celebrated as a patron of the arts.', 'Fought a bitter border war.']) });
      yr -= len;
    }
    k.rulerLog.push({ name: `${ruler.first} ${ruler.last}`, title: ruler.title, from: g.year - reign, to: null, note: 'Current ruler.' });
    k.story = `${k.name} was founded in YD ${k.founded} as ${k.kind === 'empire' ? 'an empire' : k.kind === 'citystate' ? 'a free city-state' : 'a kingdom'} of the ${CONTINENTS[k.continent].name} (${cn(k).desc}). ${k.dynasty} has ruled it for ${prev + 1} generations of leaders, and ${rs.plural} remain the dominant people.`;
    // spouse & children
    const spouse = createPerson(g, r, { race: r.chance(0.85) ? k.mainRace : undefined, gender: gender === 'female' ? 'male' : 'female', birthYear: ruler.birthYear + Math.round(r.int(-4, 5) * rs.lifeScale), kingdomId: k.id, settlementId: k.capitalId, cls: 'royal', notable: true, royalOf: k.id });
    marry(ruler, spouse);
    k.royalIds.push(spouse.id);
    const nk = r.weighted([0, 1, 2, 3, 4], (n) => [3, 20, 30, 28, 14][n]) ?? 2;
    const fertLo = rs.fertility[0];
    const mother = ruler.gender === 'female' ? ruler : spouse;
    const father = ruler.gender === 'female' ? spouse : ruler;
    let by = Math.max(ruler.birthYear, spouse.birthYear) + fertLo + Math.round(r.int(0, 4) * rs.lifeScale);
    for (let i = 0; i < nk; i++) {
      if (by > g.year - 1) break;
      const c = makeChild(g, r, mother, father, by);
      c.royalOf = k.id; c.notable = true; c.cls = 'royal';
      k.royalIds.push(c.id);
      by += Math.round(r.int(1, 4) * Math.max(1, rs.lifeScale * 0.8));
    }
    const kids = ruler.childIds.map((id) => g.people[id]).filter((c) => c && c.deathYear === null).sort((a, b) => a.birthYear - b.birthYear);
    k.heirId = kids.length ? kids[0].id : null;
    // notables
    const careers: CareerId[] = ['scholar', 'general', 'guildMaster', 'merchant', 'mage', 'priest', 'diplomat', 'adventurer'];
    for (const c of r.pickN(careers, 4)) {
      const rc = r.chance(0.7) ? k.mainRace : undefined;
      const p = createPerson(g, r, { race: rc, birthYear: g.year - Math.round(r.int(26, 62) * (rc ? rs.lifeScale : 1)), kingdomId: k.id, careerId: c, careerLevel: r.int(2, 4), notable: true, cls: r.pick(['artisan', 'merchant', 'gentry', 'noble']) });
      p.title = undefined;
    }
  }
  // starting alliances/wars into history
  const nm = (i: number) => g.world.kingdoms[i].name;
  for (const [a, b] of g.world.alliances) addHistory(g, g.year - 8, `${nm(a)} and ${nm(b)} swore the Pact of Shared Banners.`, 'alliance', 2, a);
  for (const w of g.world.wars) addHistory(g, g.year - 2, `War broke out between ${nm(w.a)} and ${nm(w.b)} over ${w.cause}.`, 'war', 3, w.a);
}
