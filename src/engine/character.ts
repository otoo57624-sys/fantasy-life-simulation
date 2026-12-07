// CharacterEngine & RaceEngine: believable person generation.
import { RACE_DEFS, ancientBloodlines, type RaceDef } from '../data/races';
import { RARE_ABILITIES } from '../data/magic';
import { AMBITIONS } from '../data/lore';
import { CLASSES, ATTRS, TRAITS, SCHOOLS, SKILLS, RACES, type AttrId, type Gender, type GameState, type Life, type Look, type Person, type RaceId, type SchoolId, type SkillId, type SocialClass, type TraitId, type EduId, type CareerId } from './types';
import { clamp, type RNG } from './rng';
import { ageEq } from './util';

export function makeName(r: RNG, race: RaceId, gender: Gender, last?: string): { first: string; last: string } {
  const n = RACE_DEFS[race].names;
  const mid = r.chance(0.5) ? r.pick(n.me) : '';
  const femEnd = ['a', 'ia', 'ael', 'wyn', 'ra', 'ith', 'eth', 'ine', 'iel', 'ora'];
  let first = r.pick(n.fs) + mid + r.pick(n.fe);
  if (gender === 'female' && r.chance(0.7)) first = r.pick(n.fs) + mid + r.pick(femEnd);
  first = first.charAt(0).toUpperCase() + first.slice(1);
  first = first.replace(/(.)\1{2,}/g, '$1$1');
  return { first, last: last ?? r.pick(n.ls) + r.pick(n.le) };
}

export function rollGender(r: RNG): Gender {
  const x = r.next();
  return x < 0.48 ? 'male' : x < 0.96 ? 'female' : 'androgynous';
}

export function rollClass(r: RNG, bias = 0): SocialClass {
  const w = [5, 30, 28, 14, 11, 7, 3.5, 0.4];
  const cls = r.weighted(CLASSES.map((_, i) => i), (i) => w[i] * (1 + bias * (i - 3.5) * 0.14));
  return CLASSES[cls ?? 2];
}
export const classRank = (c: SocialClass) => CLASSES.indexOf(c);
export const CLASS_WEALTH: Record<SocialClass, number> = { outcast: 500, peasant: 3000, commoner: 12000, artisan: 40000, merchant: 150000, gentry: 600000, noble: 3000000, royal: 20000000 };

export function rollAttrs(r: RNG, race: RaceDef): Record<AttrId, number> {
  const a = {} as Record<AttrId, number>;
  for (const k of ATTRS) a[k] = Math.round(clamp(r.gauss(42, 14) + (race.attrMod[k] ?? 0), 3, 98));
  return a;
}
export function rollTraits(r: RNG, race: RaceDef, n: number): TraitId[] {
  const out: TraitId[] = [];
  let guard = 0;
  while (out.length < n && guard++ < 30) {
    const t = r.weighted(TRAITS, (x) => (race.traitBias[x] ?? 1) * (out.includes(x) ? 0 : 1));
    if (!t) break;
    // avoid contradictory pairs
    const bad: Partial<Record<TraitId, TraitId>> = { kind: 'ruthless', ruthless: 'kind', brave: 'cautious', cautious: 'brave', loyal: 'rebellious', rebellious: 'loyal', disciplined: 'rebellious', compassionate: 'greedy', greedy: 'compassionate' };
    if (out.some((o) => bad[t] === o)) continue;
    out.push(t);
  }
  return out;
}
export function rollMagic(r: RNG, race: RaceDef): { school: SchoolId | null; affinity: number; rare: string[]; bloodline?: string } {
  if (!r.chance(race.magicRate * 0.62)) return { school: null, affinity: 0, rare: [] };
  const school = r.weighted(SCHOOLS, (s) => race.schools[s] ?? 0.4) ?? 'fire';
  const bonus = (race.attrMod.magicPotential ?? 0) * 0.6;
  let affinity = Math.round(clamp(r.gauss(38 + bonus, 20), 6, 100));
  const rare: string[] = [];
  const rareChance = race.id === 'ancient' ? 0.5 : 0.018 + (affinity > 80 ? 0.05 : 0);
  if (r.chance(rareChance)) {
    rare.push(r.pick(Object.keys(RARE_ABILITIES)));
    affinity = Math.max(affinity, 70);
  }
  const bloodline = race.id === 'ancient' ? r.pick(ancientBloodlines) : undefined;
  return { school, affinity, rare, bloodline };
}
export function rollLook(r: RNG, race: RaceDef): Look {
  return { skin: r.int(0, race.skin.length - 1), hair: r.int(0, race.hair.length - 1), eyes: r.int(0, race.eyes.length - 1), style: r.int(0, 5) };
}

export function raceForKingdom(g: GameState, r: RNG, kid: number): RaceId {
  const k = g.world.kingdoms[kid];
  const main = k?.mainRace ?? 'human';
  return r.weighted(RACES, (x) => RACE_DEFS[x].weight * (x === main ? 6 : 1) * (x === 'human' ? 1.2 : 1)) ?? 'human';
}
export function pickSettlement(g: GameState, r: RNG, kid: number): number {
  const ss = g.world.settlements.filter((s) => s.kingdomId === kid);
  if (ss.length === 0) return 0;
  return (r.weighted(ss, (s) => s.pop) ?? ss[0]).id;
}

export interface PersonOpts {
  race?: RaceId; mixed?: RaceId; gender?: Gender; birthYear: number; kingdomId: number; settlementId?: number; cls?: SocialClass; last?: string;
  notable?: boolean; fatherId?: number | null; motherId?: number | null; careerId?: CareerId; careerLevel?: number; copper?: number; royalOf?: number; traits?: TraitId[]; edu?: EduId;
}

export function createPerson(g: GameState, r: RNG, o: PersonOpts): Person {
  const race = o.race ?? raceForKingdom(g, r, o.kingdomId);
  const rd = RACE_DEFS[race];
  const gender = o.gender ?? rollGender(r);
  const nm = makeName(r, race, gender, o.last);
  const cls = o.cls ?? rollClass(r, rd.classBias);
  const magic = rollMagic(r, rd);
  const attrs = rollAttrs(r, rd);
  attrs.magicPotential = magic.school ? Math.round(clamp(attrs.magicPotential * 0.5 + magic.affinity * 0.5, 5, 100)) : Math.min(attrs.magicPotential, 22);
  const p: Person = {
    id: g.nextId++, first: nm.first, last: nm.last, race, mixed: o.mixed, gender, birthYear: o.birthYear, deathYear: null,
    kingdomId: o.kingdomId, settlementId: o.settlementId ?? pickSettlement(g, r, o.kingdomId), cls,
    traits: o.traits ?? rollTraits(r, rd, r.int(2, 3)), attrs, school: magic.school, affinity: magic.affinity, bloodline: magic.bloodline, rare: magic.rare,
    careerId: o.careerId ?? 'none', careerLevel: o.careerLevel ?? 0, copper: o.copper ?? Math.round(CLASS_WEALTH[cls] * (0.4 + r.next() * 1.4)),
    fatherId: o.fatherId ?? null, motherId: o.motherId ?? null, spouseId: null, exSpouses: [], childIds: [],
    ambition: r.pick(AMBITIONS), look: rollLook(r, rd), notable: o.notable, royalOf: o.royalOf, edu: o.edu ?? 'none',
  };
  // children begin below their adult potential
  const eq = ageEq(p, g.year);
  if (eq < 18) {
    p.pot = { ...p.attrs };
    const f = 0.5 + 0.5 * (eq / 18);
    for (const k of ATTRS) if (k !== 'luck' && k !== 'magicPotential') p.attrs[k] = Math.max(3, Math.round(p.attrs[k] * f));
  }
  g.people[p.id] = p;
  return p;
}

export function newLife(r: RNG, p: Person): Life {
  const skills = {} as Record<SkillId, number>;
  for (const s of SKILLS) skills[s] = r.int(0, 4);
  const mastery = {} as Record<SchoolId, number>;
  for (const s of SCHOOLS) mastery[s] = 0;
  return {
    health: 90 + r.int(0, 10), mana: 0, happiness: 60, copper: 0, reputation: 0, fame: 0, infamy: 0, skills,
    edu: { path: 'none', years: 0, completed: [], level: 0, school: '' }, careerXp: 0, careerYears: 0, careerLog: [],
    magic: { control: p.school ? Math.round(p.affinity * 0.1) : 0, mastery, spells: {}, forbidden: 0, corruption: 0, awakened: false, rare: [...p.rare], institution: null },
    inventory: [{ id: 'commoner-clothes', qty: 1, equipped: true }], property: [], lifestyle: 1, housing: 'family', focus: 'balanced',
    flags: {}, cooldowns: {}, relations: [], log: [], feats: [], discovered: [], encountered: [], quests: [], board: [], boardYear: -9999,
    guild: null, titles: [], ap: 3, expedition: -999, kills: 0, expeditions: 0,
  };
}

export function appearanceOf(p: Person): string {
  const rd = RACE_DEFS[p.race];
  const a = rd.appearance[(p.look.style + p.look.hair) % rd.appearance.length];
  const build = p.attrs.strength > 62 ? 'powerfully built' : p.attrs.agility > 62 ? 'lithe and quick' : p.attrs.strength < 30 ? 'slight of frame' : 'of average build';
  return `${p.gender === 'androgynous' ? 'Androgynous' : p.gender === 'male' ? 'Male' : 'Female'}, ${build}, with ${a}.`;
}

/** Natural talents derived from attributes — describes what this person is good at. */
export function talentsOf(p: Person): string[] {
  const t: string[] = [];
  const a = p.attrs;
  if (a.intelligence > 60) t.push('Sharp mind for study and strategy');
  if (a.strength > 62) t.push('Natural physical power');
  if (a.agility > 62) t.push('Quick reflexes and fine motor control');
  if (a.charisma > 62) t.push('Magnetic presence');
  if (a.creativity > 62) t.push('Inventive, artistic imagination');
  if (a.leadership > 60) t.push('A born leader');
  if (a.luck > 62) t.push('Fortune favors them');
  if (a.wisdom > 62) t.push('Deep intuition and judgment');
  if (a.discipline > 62) t.push('Iron self-control');
  if (p.affinity > 70) t.push('Exceptional magical gift');
  return t.length ? t : ['No standout gift — a life of balance'];
}
