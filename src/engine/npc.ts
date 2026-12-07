// NPCSimulationEngine: births, deaths, marriages, careers and deeds of everyone who is not the player.
import { RACE_DEFS } from '../data/races';
import { CAREERS } from '../data/careers';
import { ATTRS, type CareerId, type GameState, type Person } from './types';
import { CLASS_WEALTH, classRank, createPerson } from './character';
import { isRelated, makeChild, marry } from './family';
import { addHistory } from './history';
import { deathChance, isAlive, isSingle, killPerson } from './lifecycle';
import { RNG } from './rng';
import { ageEq, ageOf, fullName } from './util';

const CLASS_CAREER: CareerId[] = ['none', 'farmer', 'farmer', 'blacksmith', 'merchant', 'noble', 'noble', 'noble'];

function causeOf(g: GameState, r: RNG, p: Person): string {
  const eq = ageEq(p, g.year);
  const k = g.world.kingdoms[p.kingdomId];
  if (eq > 62) return 'old age';
  if (k?.crisis?.kind === 'plague' && r.chance(0.6)) return 'the Grey Fever';
  if ((p.careerId === 'soldier' || p.careerId === 'knight') && k && g.world.wars.some((w) => w.a === k.id || w.b === k.id)) return 'wounds taken in battle';
  return r.pick(['a wasting fever', 'an accident', 'a hard winter', 'a fall from a horse', 'illness', 'a brigand\'s blade']);
}

function protectedIds(g: GameState): Set<number> {
  const keep = new Set<number>();
  const roots = [g.playerId, ...g.lineage, ...g.pastLives.map((l) => l.personId)];
  const add = (id: number | null, depth: number) => {
    if (id === null || keep.has(id)) return;
    const p = g.people[id];
    keep.add(id);
    if (!p || depth <= 0) return;
    add(p.fatherId, depth - 1); add(p.motherId, depth - 1); add(p.spouseId, depth - 1);
    for (const c of p.childIds) add(c, depth - 1);
  };
  for (const id of roots) add(id, 4);
  const me = g.people[g.playerId];
  if (me?.life) for (const rel of me.life.relations) keep.add(rel.npcId);
  for (const k of g.world.kingdoms) { if (k.rulerId !== null) keep.add(k.rulerId); if (k.heirId !== null) keep.add(k.heirId); }
  return keep;
}

export function simulateNPCs(g: GameState, r: RNG) {
  const year = g.year;
  const people = Object.values(g.people);
  const keep = year % 10 === 0 ? protectedIds(g) : null;
  let alive = 0;
  for (const p of people) if (p.deathYear === null) alive++;
  const crowd = Math.max(0, 1 - alive / 800);
  const singles: Record<number, Person[]> = {};
  for (const p of people) {
    if (p.deathYear === null && ageEq(p, year) >= 18 && ageEq(p, year) < 55 && isSingle(g, p)) (singles[p.kingdomId] ??= []).push(p);
  }
  for (const p of people) {
    if (p.id === g.playerId) continue;
    if (p.deathYear !== null) {
      if (keep && year - p.deathYear > 40 && !keep.has(p.id)) delete g.people[p.id];
      continue;
    }
    if (r.chance(deathChance(g, p))) { killPerson(g, r, p, causeOf(g, r, p)); continue; }
    const eq = ageEq(p, year);
    const rd = RACE_DEFS[p.race];
    // growth
    growAttrs(p, eq);
    // career
    if (eq >= 16 && p.careerId === 'none' && p.spouseId !== null && p.gender === 'female' && r.chance(0.3)) { /* homemaker: stays careerless */ }
    else if (eq >= 16 && p.careerId === 'none') { p.careerId = CLASS_CAREER[classRank(p.cls)]; p.careerLevel = 0; }
    if (eq >= 18 && p.careerId !== 'none' && !p.royalOf && p.careerLevel < 4 && r.chance(0.06 + (p.traits.includes('ambitious') ? 0.04 : 0))) p.careerLevel++;
    if (eq >= 18 && eq < 66) {
      const c = CAREERS[p.careerId];
      p.copper += Math.round(c.salary[Math.min(p.careerLevel, c.salary.length - 1)] * 100 * 0.12 * r.float(0.5, 1.5));
      p.copper = Math.min(p.copper, CLASS_WEALTH[p.cls] * 60);
      if (r.chance(0.02)) p.copper = Math.round(p.copper * r.float(0.6, 1.1));
    }
    // deeds
    if (p.notable && eq > 25 && p.careerLevel >= 3 && r.chance(0.0045) && !p.royalOf) deed(g, r, p);
    // marriage
    if (eq >= 18 && eq < 52 && p.notable && isSingle(g, p) && r.chance(0.065)) {
      const pool = (singles[p.kingdomId] ?? []).filter((q) => q.id !== p.id && q.deathYear === null && isSingle(g, q) && Math.abs(ageEq(q, year) - eq) < 9 && Math.abs(classRank(q.cls) - classRank(p.cls)) <= 2 && (q.gender !== p.gender || q.gender === 'androgynous' || p.gender === 'androgynous') && !isRelated(g, p, q));
      if (pool.length) {
        const q = r.pick(pool);
        if (p.spouseId !== null) p.exSpouses.push(p.spouseId);
        if (q.spouseId !== null) q.exSpouses.push(q.spouseId);
        marry(p, q);
        if (p.royalOf !== undefined || q.royalOf !== undefined) {
          const k = g.world.kingdoms[p.royalOf ?? q.royalOf ?? p.kingdomId];
          if (k && !k.royalIds.includes(q.id)) k.royalIds.push(q.id);
          if (k && !k.royalIds.includes(p.id)) k.royalIds.push(p.id);
          if (p.royalOf === k?.id) q.royalOf = k.id; else if (q.royalOf === k?.id) p.royalOf = k.id;
          addHistory(g, year, `A royal marriage joined ${fullName(p)} and ${fullName(q)} in ${k?.name ?? 'the realm'}.`, 'ruler', 2, k?.id);
        }
      }
    }
    // births (handled via the mother)
    if (p.spouseId !== null && p.gender !== 'male') {
      const sp = g.people[p.spouseId];
      if (isAlive(sp) && sp.gender !== 'female' || (isAlive(sp) && p.gender === 'female')) {
        if (isAlive(sp) && eq >= rd.fertility[0] / rd.lifeScale && ageOf(p, year) <= rd.fertility[1] && p.childIds.length < 6 && r.chance(0.15 * crowd / Math.pow(rd.lifeScale, 0.85))) {
          const lastBirth = p.childIds.map((id) => g.people[id]?.birthYear ?? -9999).reduce((a, b) => Math.max(a, b), -9999);
          if (year - lastBirth >= Math.max(2, Math.round(2 * rd.lifeScale * 0.8)) && ageEq(sp, year) < 70) {
            const child = makeChild(g, r, p, sp.gender === 'male' ? sp : null, year);
            child.notable = true;
            const k = g.world.kingdoms[p.royalOf ?? -1];
            if (k) { if (!k.royalIds.includes(child.id)) k.royalIds.push(child.id); child.royalOf = k.id; child.cls = 'royal'; if (k.heirId === null) k.heirId = child.id; }
          }
        }
      }
    }
  }
  // keep kingdoms supplied with notables
  if (year % 3 === 0) {
    for (const k of g.world.kingdoms) {
      if (!k.alive) continue;
      const n = Object.values(g.people).filter((p) => p.deathYear === null && p.kingdomId === k.id && p.notable && ageEq(p, year) > 24 && !p.royalOf).length;
      if (n < 3 && r.chance(0.5)) {
        const c = r.pick(['scholar', 'general', 'guildMaster', 'merchant', 'mage', 'priest', 'diplomat'] as CareerId[]);
        createPerson(g, r, { birthYear: year - r.int(26, 55), kingdomId: k.id, careerId: c, careerLevel: r.int(1, 4), notable: true, cls: r.pick(['artisan', 'merchant', 'gentry']) });
      }
    }
    for (const k of g.world.kingdoms) k.royalIds = k.royalIds.filter((id) => g.people[id]);
  }
}

function deed(g: GameState, r: RNG, p: Person) {
  const k = g.world.kingdoms[p.kingdomId];
  const n = fullName(p);
  const place = k?.name ?? 'the realm';
  const t: Partial<Record<CareerId, string[]>> = {
    mage: [`The mage ${n} of ${place} unveiled a new spell that drew scholars from three kingdoms.`, `Archmage ${n} sealed a rift of wild magic near ${place}.`],
    scholar: [`${n} of ${place} published a celebrated history of the Sundering.`, `The scholar ${n} deciphered a fragment of Aurel script.`],
    adventurer: [`The adventurer ${n} returned to ${place} with the treasures of a lost vault.`, `${n} slew a monster that had terrorized the borderlands of ${place}.`],
    general: [`General ${n} of ${place} won a famous defense of the frontier.`],
    merchant: [`${n} established a trading house linking ${place} to distant ports.`],
    guildMaster: [`${n} reformed the guild charters of ${place}.`],
    priest: [`${n} founded a hospital-temple in ${place}.`],
    diplomat: [`${n} negotiated a delicate treaty on behalf of ${place}.`],
    explorer: [`${n} charted a route to uncharted lands.`],
  };
  const list = t[p.careerId];
  if (list) { addHistory(g, g.year, r.pick(list), 'legend', 1, p.kingdomId); if (k && r.chance(0.5)) k.reputation = Math.min(100, k.reputation + 1); }
}

/** Children grow toward their adult potential. */
export function growAttrs(p: Person, eq: number) {
  if (!p.pot) return;
  const left = Math.max(1, 18 - eq);
  for (const k of ATTRS) if (p.attrs[k] < p.pot[k]) p.attrs[k] = Math.min(p.pot[k], Math.round(p.attrs[k] + Math.max(0.6, (p.pot[k] - p.attrs[k]) / left)));
  if (eq >= 18) delete p.pot;
}
