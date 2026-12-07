// FamilyEngine: birth families, inheritance, marriage, family trees.
import { RACE_DEFS } from '../data/races';
import { CAREERS } from '../data/careers';
import { ATTRS, RACES, type AttrId, type CareerId, type GameState, type Gender, type Person, type RaceId, type SocialClass } from './types';
import { CLASS_WEALTH, classRank, createPerson, newLife, raceForKingdom, rollClass, rollGender } from './character';
import { addRel } from './relationships';
import { clamp, type RNG } from './rng';
import { ageEq, ageOf, lifeOf } from './util';

export function setAttrs(p: Person, attrs: Record<AttrId, number>, year: number) {
  const eq = ageEq(p, year);
  if (eq < 18) {
    p.pot = { ...attrs };
    const f = 0.5 + 0.5 * (eq / 18);
    p.attrs = { ...attrs };
    for (const k of ATTRS) if (k !== 'luck' && k !== 'magicPotential') p.attrs[k] = Math.max(3, Math.round(attrs[k] * f));
  } else {
    p.attrs = { ...attrs };
    delete p.pot;
  }
}

export function makeChild(g: GameState, r: RNG, mother: Person | null, father: Person | null, year: number, o: { gender?: Gender } = {}): Person {
  const parents = [mother, father].filter(Boolean) as Person[];
  const main = r.pick(parents);
  const other = parents.find((p) => p !== main);
  const mixed: RaceId | undefined = other && other.race !== main.race ? other.race : undefined;
  const cls = father && mother ? (classRank(father.cls) >= classRank(mother.cls) ? father.cls : mother.cls) : main.cls;
  const c = createPerson(g, r, {
    race: main.race, mixed, kingdomId: main.kingdomId, settlementId: main.settlementId, cls, last: (father ?? main).last, fatherId: father?.id ?? null, motherId: mother?.id ?? null,
    gender: o.gender ?? rollGender(r), birthYear: year, copper: 0, royalOf: main.royalOf,
  });
  const attrs = {} as Record<AttrId, number>;
  for (const k of ATTRS) {
    const vals = parents.map((p) => p.pot?.[k] ?? p.attrs[k]);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    attrs[k] = Math.round(clamp(avg * 0.75 + (c.pot?.[k] ?? c.attrs[k]) * 0.25 + r.gauss(0, 6), 3, 98));
  }
  // inherit traits (0–2) then fill with fresh ones
  const inherited = parents.flatMap((p) => p.traits).filter(() => r.chance(0.28));
  const traits = Array.from(new Set(inherited)).slice(0, 2);
  for (const t of c.traits) if (traits.length < 3 && !traits.includes(t)) traits.push(t);
  c.traits = traits;
  // magical inheritance
  const mages = parents.filter((p) => p.school);
  if (mages.length && r.chance(0.6)) {
    const src = r.pick(mages);
    c.school = src.school;
    c.affinity = Math.round(clamp((mages.reduce((a, b) => a + b.affinity, 0) / mages.length) * 0.82 + r.gauss(0, 12), 6, 100));
    if (src.bloodline && r.chance(0.5)) c.bloodline = src.bloodline;
    const rares = parents.flatMap((p) => p.rare);
    if (rares.length && r.chance(0.3)) c.rare = [r.pick(rares)];
  } else if (!mages.length && c.school && r.chance(0.5)) {
    c.school = null; c.affinity = 0; c.rare = []; c.bloodline = undefined; // mundane parents → fewer mages
  }
  attrs.magicPotential = c.school ? Math.round(clamp(attrs.magicPotential * 0.5 + c.affinity * 0.5, 5, 100)) : Math.min(attrs.magicPotential, 22);
  setAttrs(c, attrs, year);
  // inherited appearance
  c.look.skin = r.chance(0.7) ? main.look.skin % RACE_DEFS[c.race].skin.length : c.look.skin;
  c.look.hair = r.chance(0.6) ? (other ?? main).look.hair % RACE_DEFS[c.race].hair.length : c.look.hair;
  main.childIds.push(c.id);
  if (other) other.childIds.push(c.id);
  return c;
}

export function marry(a: Person, b: Person) {
  a.spouseId = b.id;
  b.spouseId = a.id;
}
export function divorceOrWiden(g: GameState, p: Person, cause: 'death' | 'split') {
  if (p.spouseId === null) return;
  const s = g.people[p.spouseId];
  if (s) { s.exSpouses.push(p.id); if (s.spouseId === p.id) s.spouseId = null; }
  p.exSpouses.push(p.spouseId);
  p.spouseId = null;
  void cause;
}

export function ancestors(g: GameState, p: Person, depth = 3): Set<number> {
  const out = new Set<number>([p.id]);
  let frontier: Person[] = [p];
  for (let d = 0; d < depth; d++) {
    const next: Person[] = [];
    for (const x of frontier) for (const pid of [x.fatherId, x.motherId]) if (pid !== null && g.people[pid]) { out.add(pid); next.push(g.people[pid]); } else if (pid !== null) out.add(pid);
    frontier = next;
  }
  return out;
}
/** Blood relation within three generations (blocks marriage). */
export function isRelated(g: GameState, a: Person, b: Person): boolean {
  const aa = ancestors(g, a, 3), bb = ancestors(g, b, 3);
  for (const id of aa) if (bb.has(id)) return true;
  return false;
}

const CLASS_CAREERS: Record<SocialClass, CareerId[]> = {
  outcast: ['none', 'farmer'], peasant: ['farmer', 'farmer', 'carpenter'], commoner: ['farmer', 'carpenter', 'soldier', 'blacksmith'], artisan: ['blacksmith', 'carpenter', 'alchemist', 'guildMember'],
  merchant: ['merchant', 'merchant', 'guildMember'], gentry: ['noble', 'scholar', 'diplomat', 'knight'], noble: ['noble', 'noble', 'general'], royal: ['noble'],
};

function aliveAt(r: RNG, p: Person, year: number) {
  const rd = RACE_DEFS[p.race];
  const age = ageOf(p, year);
  const f = age / rd.lifespan;
  const alive = r.chance(f < 0.55 ? 0.96 : f < 0.8 ? 0.6 : f < 1 ? 0.2 : 0.03);
  if (!alive) {
    p.deathYear = p.birthYear + Math.min(age, Math.round(rd.lifespan * r.float(0.6, 1.05)));
    if (p.deathYear > year - 1) p.deathYear = year - 1;
    p.deathCause = f > 0.6 ? 'old age' : r.pick(['fever', 'an accident', 'a harsh winter', 'a battle', 'a plague']);
  }
}

function adult(g: GameState, r: RNG, o: { race: RaceId; gender: Gender; ageYears: number; kingdomId: number; settlementId: number; cls: SocialClass; last?: string; notable?: boolean }): Person {
  const rd = RACE_DEFS[o.race];
  const car = r.pick(CLASS_CAREERS[o.cls]);
  const p = createPerson(g, r, { race: o.race, gender: o.gender, birthYear: g.year - o.ageYears, kingdomId: o.kingdomId, settlementId: o.settlementId, cls: o.cls, last: o.last, careerId: car, careerLevel: r.int(0, 3), notable: o.notable });
  void rd;
  return p;
}

/** Create the player's character together with a believable birth family. */
export function createBirthFamily(g: GameState, r: RNG, o: { race?: RaceId; cls?: SocialClass; kingdomId?: number; gender?: Gender; name?: { first: string; last: string } }): Person {
  const alive = g.world.kingdoms.filter((k) => k.alive);
  let k = o.kingdomId !== undefined ? g.world.kingdoms[o.kingdomId] : undefined;
  if (!k) k = r.weighted(alive, (x) => x.pop * (o.race && x.mainRace === o.race ? 6 : 1)) ?? alive[0];
  const race: RaceId = o.race ?? raceForKingdom(g, r, k.id);
  const rd = RACE_DEFS[race];
  let cls: SocialClass = o.cls ?? rollClass(r, rd.classBias);
  const ss = g.world.settlements.filter((s) => s.kingdomId === k.id);
  const home = r.weighted(ss, (s) => s.pop) ?? ss[0];
  const year = g.year;

  let father: Person, mother: Person;
  let royalFamily = false;
  if (cls === 'royal') {
    const ruler = k.rulerId !== null ? g.people[k.rulerId] : undefined;
    const spouse = ruler && ruler.spouseId !== null ? g.people[ruler.spouseId] : undefined;
    const ok = ruler && spouse && ruler.deathYear === null && spouse.deathYear === null && ageEq(spouse, year) < 44 && ageEq(ruler, year) < 58 && ageEq(spouse, year) > 19;
    if (ok && ruler && spouse) {
      royalFamily = true;
      father = ruler.gender === 'female' ? spouse : ruler;
      mother = ruler.gender === 'female' ? ruler : spouse;
    } else cls = 'noble';
  }
  if (!royalFamily) {
    const prace = r.chance(0.88) ? race : (r.weighted(RACES, (x) => RACE_DEFS[x].weight * (x === 'ancient' ? 0 : 1)) ?? race);
    const last = o.name?.last;
    const fa = adult(g, r, { race, gender: 'male', ageYears: Math.round(rd.fertility[0] + r.int(2, 14) * rd.lifeScale), kingdomId: k.id, settlementId: home.id, cls, last });
    const mo = adult(g, r, { race: prace, gender: 'female', ageYears: Math.round(rd.fertility[0] + r.int(0, 10) * rd.lifeScale), kingdomId: k.id, settlementId: home.id, cls, last: undefined });
    mo.last = r.chance(0.6) ? fa.last : mo.last;
    marry(fa, mo);
    fa.copper = Math.round(CLASS_WEALTH[cls] * (0.6 + r.next()));
    mo.copper = Math.round(CLASS_WEALTH[cls] * 0.3 * r.next());
    father = fa; mother = mo;
    // grandparents
    for (const parent of [fa, mo]) {
      for (const gen of ['male', 'female'] as Gender[]) {
        if (!r.chance(0.82)) continue;
        const gp = createPerson(g, r, { race: parent.race, gender: gen, birthYear: parent.birthYear - Math.round(RACE_DEFS[parent.race].fertility[0] + r.int(1, 14) * RACE_DEFS[parent.race].lifeScale), kingdomId: k.id, settlementId: home.id, cls, last: gen === 'male' ? parent.last : undefined, careerId: r.pick(CLASS_CAREERS[cls]), careerLevel: r.int(1, 4) });
        aliveAt(r, gp, year);
        if (parent === fa) { if (gen === 'male') gp.last = fa.last; }
        gp.childIds.push(parent.id);
        if (gen === 'male') parent.fatherId = gp.id; else parent.motherId = gp.id;
      }
      const gf = parent.fatherId !== null ? g.people[parent.fatherId] : null, gm = parent.motherId !== null ? g.people[parent.motherId] : null;
      if (gf && gm && gf.deathYear === null || (gf && gm && gm.deathYear === null)) marry(gf, gm);
      else if (gf && gm) { gf.spouseId = null; }
    }
  } else {
    father = father!; mother = mother!;
  }
  // the player
  const gender: Gender = o.gender ?? rollGender(r);
  const c = makeChild(g, r, mother, father, year, { gender });
  c.race = race; // player's race is the chosen one (parents may differ)
  if (c.mixed === race) c.mixed = undefined;
  if (c.race !== father.race && c.race !== mother.race) c.mixed = undefined;
  c.cls = royalFamily ? 'royal' : cls;
  c.kingdomId = k.id; c.settlementId = royalFamily ? (g.world.settlements[k.capitalId]?.id ?? home.id) : home.id;
  if (royalFamily) c.royalOf = k.id;
  if (o.name) { c.first = o.name.first; if (o.name.last) c.last = o.name.last; }
  c.notable = true;

  // siblings (older ones; younger ones may be born through the years)
  const nSib = royalFamily ? r.int(0, 2) : r.weighted([0, 1, 2, 3, 4], (n) => [18, 30, 28, 16, 8][n]) ?? 0;
  let by = year;
  const sibs: Person[] = [];
  for (let i = 0; i < nSib; i++) {
    by -= Math.round(r.int(1, 4) * Math.max(1, rd.lifeScale * 0.7));
    const mAge = by - mother.birthYear;
    if (mAge < RACE_DEFS[mother.race].fertility[0] || by < mother.birthYear + 14) break;
    const s = makeChild(g, r, mother, father, by);
    s.notable = true;
    if (royalFamily) s.royalOf = k.id;
    sibs.push(s);
  }
  // an aunt/uncle for texture
  const rel: Person[] = [];
  if (!royalFamily) for (const parent of [father, mother]) {
    const gp = parent.fatherId !== null ? g.people[parent.fatherId] : null;
    const gm = parent.motherId !== null ? g.people[parent.motherId] : null;
    if (gp && gm && r.chance(0.55)) {
      const pr = RACE_DEFS[gm.race];
      const by2 = parent.birthYear + (r.chance(0.5) ? 1 : -1) * Math.round(r.int(2, 6) * pr.lifeScale);
      if (by2 - gm.birthYear >= pr.fertility[0] && by2 < year - 14) {
        const u = makeChild(g, r, gm, gp, by2);
        u.notable = true; u.careerId = r.pick(CLASS_CAREERS[u.cls]); u.careerLevel = r.int(0, 3); u.copper = Math.round(CLASS_WEALTH[u.cls] * r.float(0.3, 1.2));
        rel.push(u);
      }
    }
  }
  // wire up the Life
  c.life = newLife(r, c);
  const life = c.life;
  addRel(life, father.id, 'father', year, r, c, father);
  addRel(life, mother.id, 'mother', year, r, c, mother);
  for (const s of sibs) addRel(life, s.id, 'sibling', year, r, c, s);
  for (const u of rel) addRel(life, u.id, 'relative', year, r, c, u);
  for (const pid of [father.fatherId, father.motherId, mother.fatherId, mother.motherId]) {
    const gp = pid !== null ? g.people[pid] : undefined;
    if (gp && gp.deathYear === null && gp.id !== c.id) addRel(life, gp.id, 'relative', year, r, c, gp);
  }
  if (royalFamily) {
    k.royalIds.push(c.id);
    const heir = k.heirId !== null ? g.people[k.heirId] : null;
    if (!heir || heir.deathYear !== null) k.heirId = c.id;
    if (!k.royalIds.includes(father.id)) k.royalIds.push(father.id);
  }
  return c;
}

export interface TreeNode { p: Person; spouse?: Person; children: TreeNode[] }
export function descendantsTree(g: GameState, p: Person, depth = 3): TreeNode {
  return {
    p, spouse: p.spouseId !== null ? g.people[p.spouseId] : undefined,
    children: depth <= 0 ? [] : p.childIds.map((id) => g.people[id]).filter(Boolean).sort((a, b) => a.birthYear - b.birthYear).map((c) => descendantsTree(g, c, depth - 1)),
  };
}
export function livingDescendants(g: GameState, p: Person): Person[] {
  const out: Person[] = [];
  const walk = (x: Person, d: number) => { for (const id of x.childIds) { const c = g.people[id]; if (!c) continue; if (c.deathYear === null) out.push(c); if (d < 6) walk(c, d + 1); } };
  walk(p, 0);
  return out;
}
export function describeKin(g: GameState, self: Person, other: Person): string {
  if (self.fatherId === other.id) return 'Father';
  if (self.motherId === other.id) return 'Mother';
  if (self.spouseId === other.id) return other.gender === 'male' ? 'Husband' : other.gender === 'female' ? 'Wife' : 'Spouse';
  if (self.childIds.includes(other.id)) return other.gender === 'male' ? 'Son' : other.gender === 'female' ? 'Daughter' : 'Child';
  if ((other.fatherId !== null && other.fatherId === self.fatherId) || (other.motherId !== null && other.motherId === self.motherId)) return other.gender === 'male' ? 'Brother' : other.gender === 'female' ? 'Sister' : 'Sibling';
  const gp = [self.fatherId, self.motherId].flatMap((id) => (id !== null && g.people[id] ? [g.people[id].fatherId, g.people[id].motherId] : []));
  if (gp.includes(other.id)) return other.gender === 'male' ? 'Grandfather' : 'Grandmother';
  if (other.fatherId !== null && gp.includes(other.fatherId)) return 'Aunt/Uncle';
  if (other.motherId !== null && gp.includes(other.motherId)) return 'Aunt/Uncle';
  if (other.fatherId === self.id || other.motherId === self.id) return 'Child';
  return 'Relative';
}
export function careerNameOf(p: Person): string {
  const c = CAREERS[p.careerId];
  return c.id === 'none' ? 'None' : c.levels[Math.min(p.careerLevel, c.levels.length - 1)];
}
export { lifeOf };
