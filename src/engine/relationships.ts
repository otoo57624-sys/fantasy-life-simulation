// RelationshipEngine: trust, affection, respect, familiarity, conflict.
import { createPerson } from './character';
import { clamp, type RNG } from './rng';
import { ageEq, lifeOf } from './util';
import type { GameState, Life, Person, RelKind, Relation, TraitId } from './types';

export type RelStat = 'trust' | 'affection' | 'respect' | 'familiarity' | 'conflict';
export const REL_STATS: RelStat[] = ['trust', 'affection', 'respect', 'familiarity', 'conflict'];
export const FAMILY_KINDS: RelKind[] = ['father', 'mother', 'sibling', 'spouse', 'child', 'relative'];

const BASE: Record<RelKind, [number, number, number, number, number]> = {
  father: [55, 60, 55, 75, 8], mother: [60, 68, 55, 80, 6], sibling: [50, 55, 45, 70, 15], friend: [45, 50, 40, 40, 3], rival: [15, 8, 40, 45, 55],
  mentor: [55, 40, 70, 45, 3], teacher: [45, 30, 60, 45, 4], spouse: [70, 75, 60, 85, 6], child: [60, 75, 50, 80, 6], relative: [40, 40, 40, 35, 6],
  ally: [50, 25, 55, 40, 5], lover: [55, 70, 50, 50, 5], student: [50, 45, 40, 45, 3], companion: [55, 45, 50, 50, 4],
};

const OPPOSED: [TraitId, TraitId][] = [['kind', 'ruthless'], ['compassionate', 'greedy'], ['brave', 'cautious'], ['loyal', 'rebellious'], ['disciplined', 'rebellious'], ['arrogant', 'compassionate'], ['arrogant', 'charismatic']];
/** -1..1 compatibility score between two people's traits */
export function compat(a: Person, b: Person): number {
  let s = 0;
  for (const t of a.traits) {
    if (b.traits.includes(t)) s += 0.25;
    for (const [x, y] of OPPOSED) if ((t === x && b.traits.includes(y)) || (t === y && b.traits.includes(x))) s -= 0.3;
  }
  if (a.traits.includes('kind') && b.traits.includes('kind')) s += 0.1;
  return Math.max(-1, Math.min(1, s));
}

export function findRel(life: Life, id: number): Relation | undefined {
  return life.relations.find((r) => r.npcId === id);
}
export function addRel(life: Life, id: number, kind: RelKind, year: number, r?: RNG, a?: Person, b?: Person): Relation {
  const ex = findRel(life, id);
  if (ex) {
    if (ex.kind !== kind && !FAMILY_KINDS.includes(ex.kind)) ex.kind = kind;
    return ex;
  }
  const base = BASE[kind];
  const c = a && b ? compat(a, b) * 14 : 0;
  const j = (n: number) => (r ? Math.round(r.gauss(0, 8)) : 0) + n;
  const rel: Relation = {
    npcId: id, kind, trust: clamp(j(base[0]) + c), affection: clamp(j(base[1]) + c), respect: clamp(j(base[2])), familiarity: clamp(j(base[3])), conflict: clamp(j(base[4]) - c * 0.6), since: year,
  };
  life.relations.push(rel);
  return rel;
}
export function adjustRel(rel: Relation, d: Partial<Record<RelStat, number>>) {
  for (const k of REL_STATS) if (d[k]) rel[k] = clamp(rel[k] + (d[k] as number));
}
export const relScore = (r: Relation) => Math.round((r.trust + r.affection + r.respect + r.familiarity) / 4 - r.conflict * 0.5);
export function relLabel(r: Relation): string {
  const s = relScore(r);
  if (r.conflict > 65 && s < 30) return 'Bitter enemy';
  if (s > 75) return 'Devoted';
  if (s > 58) return 'Close';
  if (s > 40) return 'Friendly';
  if (s > 22) return 'Acquaintance';
  return 'Estranged';
}

/** Yearly relationship evolution: familiarity fades without contact, conflict cools, compatibility pulls feelings. */
export function yearlyRelations(g: GameState, r: RNG) {
  const life = lifeOf(g);
  const self = g.people[g.playerId];
  for (const rel of life.relations) {
    const o = g.people[rel.npcId];
    if (!o || o.deathYear !== null) continue;
    const fam = FAMILY_KINDS.includes(rel.kind);
    const c = compat(self, o);
    if (!fam) rel.familiarity = clamp(rel.familiarity - r.int(0, 3));
    else rel.familiarity = clamp(rel.familiarity - (rel.kind === 'relative' ? 1 : 0));
    rel.conflict = clamp(rel.conflict + (rel.conflict > 12 ? -r.int(0, 3) : 0) + (c < -0.2 && r.chance(0.35) ? 1 : 0));
    if (r.chance(0.5)) rel.affection = clamp(rel.affection + Math.round(c * 2) - (rel.familiarity < 25 && !fam ? 1 : 0));
    if (r.chance(0.35)) rel.trust = clamp(rel.trust + (c > 0 ? 1 : c < -0.3 ? -1 : 0));
    // life-stage friction: teenagers clash with parents
    if ((rel.kind === 'father' || rel.kind === 'mother') && ageEq(self, g.year) > 12 && ageEq(self, g.year) < 18 && self.traits.includes('rebellious') && r.chance(0.35)) rel.conflict = clamp(rel.conflict + 3);
  }
  // prune distant acquaintances to keep list meaningful
  if (life.relations.length > 40) {
    life.relations.sort((a, b) => Number(FAMILY_KINDS.includes(b.kind)) - Number(FAMILY_KINDS.includes(a.kind)) || relScore(b) - relScore(a));
    life.relations.length = 36;
  }
}

/** Find or create someone new in the player's settlement. */
export function meetSomeone(g: GameState, r: RNG, kind: RelKind, opts?: { minEq?: number; maxEq?: number; careerId?: Person['careerId']; sameGender?: boolean }): Person {
  const self = g.people[g.playerId];
  const life = lifeOf(g);
  const myEq = ageEq(self, g.year);
  const known = new Set(life.relations.map((x) => x.npcId));
  const lo = opts?.minEq ?? Math.max(5, myEq - 6), hi = opts?.maxEq ?? myEq + 8;
  const pool = Object.values(g.people).filter((p) => p.deathYear === null && p.id !== self.id && !known.has(p.id) && p.kingdomId === self.kingdomId && ageEq(p, g.year) >= lo && ageEq(p, g.year) <= hi && p.notable === true && (!opts?.careerId || p.careerId === opts.careerId));
  let npc: Person | undefined = pool.length && r.chance(0.55) ? r.pick(pool) : undefined;
  if (!npc) {
    const eq = Math.max(lo, Math.min(hi, myEq + r.int(-3, 5)));
    const race = r.chance(0.6) ? self.race : undefined;
    const rs = race ? undefined : undefined;
    void rs;
    const age = Math.round(eq * (race ? 1 : 1)); // stage-equivalent; scaled by race below
    npc = createPerson(g, r, { race, birthYear: g.year - age, kingdomId: self.kingdomId, settlementId: self.settlementId, cls: r.chance(0.5) ? self.cls : undefined, notable: true, careerId: opts?.careerId });
    // rescale birth year according to the race's lifespan so the equivalent age is right
    const scale = npc.race === 'human' ? 1 : ageScale(npc);
    npc.birthYear = g.year - Math.round(eq * scale);
    if (npc.careerId === 'none' && eq >= 17) { npc.careerId = 'farmer'; }
  }
  addRel(life, npc.id, kind, g.year, r, self, npc);
  return npc;
}
function ageScale(p: Person): number {
  return { human: 1, highElf: 4, woodElf: 3.5, darkElf: 3.5, dwarf: 3, beastfolk: 0.85, dragonkin: 3.5, demon: 5, celestial: 5.5, halfling: 1.4, orc: 0.72, ancient: 2 }[p.race];
}
