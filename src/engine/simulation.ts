// SimulationEngine: the yearly loop that ties all systems together.
import { DIETS } from '../data/items';
import { RACE_DEFS } from '../data/races';
import { checkAchievements } from './achievements';
import { refreshBoard } from './adventure';
import { yearlyCareer, yearlyEducation } from './career';
import { yearlyEconomy, updateMarket } from './economy';
import { yearlyEvents } from './eventEngine';
import { makeChild } from './family';
import { addHistory } from './history';
import { simulateKingdoms } from './kingdom';
import { deathChance, isAlive, killPerson } from './lifecycle';
import { yearlyMagic } from './magic';
import { growAttrs, simulateNPCs } from './npc';
import { addRel, findRel, yearlyRelations } from './relationships';
import { RNG, clamp } from './rng';
import { buildSummary } from './summary';
import { ATTRS, SKILLS, type GameState, type TraitId } from './types';
import { ageEq, ageOf, fullName, lifeOf, logLife, me } from './util';

export type StopReason = 'event' | 'death' | 'done';

function personalityDevelopment(g: GameState, r: RNG) {
  const p = me(g);
  const eq = ageEq(p, g.year);
  if (eq < 8 || eq > 45 || p.traits.length >= 4 || !r.chance(0.07)) return;
  const a = p.attrs;
  const bad: Partial<Record<TraitId, TraitId[]>> = { brave: ['cautious'], cautious: ['brave'], kind: ['ruthless'], ruthless: ['kind', 'compassionate'], loyal: ['rebellious'], rebellious: ['loyal', 'disciplined'], disciplined: ['rebellious'], compassionate: ['greedy', 'ruthless'], greedy: ['compassionate'] };
  const pool: [TraitId, number][] = [['intelligent', a.intelligence], ['charismatic', a.charisma], ['brave', a.strength / 1.4], ['disciplined', a.discipline], ['curious', a.creativity], ['ambitious', a.leadership], ['mysterious', a.magicPotential / 1.5], ['cautious', 100 - a.luck / 2 - a.strength / 3], ['kind', a.wisdom / 1.5]];
  const t = r.weighted(pool.filter(([t]) => !p.traits.includes(t) && !p.traits.some((o) => bad[o]?.includes(t))), (x) => Math.max(1, x[1] - 35) ** 1.5);
  if (t) { p.traits.push(t[0]); logLife(lifeOf(g), g.year, `Experience shaped you: you became more ${t[0]}.`, 'life', 2); }
}

function healthAndMood(g: GameState, r: RNG) {
  const p = me(g), life = lifeOf(g);
  const eq = ageEq(p, g.year);
  const cap = 100 - Math.max(0, eq - 55) * 0.9;
  const diet = DIETS[life.lifestyle];
  let h = life.health;
  if (h < cap) h += (eq < 25 ? 4 : 2) + (life.focus === 'rest' ? 4 : 0);
  h += diet.health * 1.5 - Math.max(0, eq - 50) * 0.1 - Math.max(0, eq - 68) * 0.3 + r.gauss(0, 1.2);
  if (life.focus === 'train') h += 0.5;
  life.health = Math.min(cap, h);
  const warm = life.relations.filter((x) => isAlive(g.people[x.npcId])).slice(0, 12).reduce((a, x) => a + (x.affection - x.conflict * 0.6), 0) / 12;
  const target = 52 + diet.happy * 2 + warm * 0.18 + (p.spouseId !== null && isAlive(g.people[p.spouseId]) ? 5 : 0) - (life.copper < 0 ? 14 : 0) + (life.focus === 'rest' || life.focus === 'social' ? 3 : 0) + (p.traits.includes('kind') ? 2 : 0) + (life.magic.corruption > 30 ? -6 : 0);
  life.happiness = clamp(life.happiness + (target - life.happiness) * 0.28 + r.gauss(0, 1.5));
  if (life.happiness < 15) life.health -= 1.5;
}

function focusEffects(g: GameState, r: RNG) {
  const p = me(g), life = lifeOf(g);
  const eq = ageEq(p, g.year);
  const f = life.focus;
  const inc = (k: (typeof ATTRS)[number], chance: number) => { if (r.chance(chance)) { p.attrs[k] = clamp(p.attrs[k] + 1); if (p.pot) p.pot[k] = clamp(p.pot[k] + 1); } };
  const adv = eq < 18 ? 1 : eq < 45 ? 0.8 : 0.4;
  if (f === 'study') { life.skills.scholarship = clamp(life.skills.scholarship + r.float(1.5, 3.5) * adv); inc('intelligence', 0.35 * adv); inc('wisdom', 0.15 * adv); }
  else if (f === 'train') { life.skills.combat = clamp(life.skills.combat + r.float(1, 3) * adv); inc('strength', 0.3 * adv); inc('agility', 0.3 * adv); inc('discipline', 0.15); }
  else if (f === 'social') {
    life.skills.diplomacy = clamp(life.skills.diplomacy + r.float(1, 2.5) * adv); inc('charisma', 0.3 * adv);
    for (const rel of life.relations) if (isAlive(g.people[rel.npcId]) && ['friend', 'mentor', 'ally', 'lover', 'companion'].includes(rel.kind)) { rel.familiarity = clamp(rel.familiarity + 3); rel.affection = clamp(rel.affection + 1); }
  } else if (f === 'adventure') { life.skills.survival = clamp(life.skills.survival + r.float(1, 3) * adv); life.skills.combat = clamp(life.skills.combat + r.float(0.3, 1.5)); life.health -= r.float(0, 3); }
  else if (f === 'rest') { life.happiness = clamp(life.happiness + 2); }
  // passive growth
  for (const s of SKILLS) if (r.chance(0.1)) life.skills[s] = clamp(life.skills[s] + 0.4);
  if (eq > 60) for (const k of ['strength', 'agility'] as const) if (r.chance(0.25)) p.attrs[k] = clamp(p.attrs[k] - 1);
  if (eq < 30 && f !== 'rest') inc(r.pick(ATTRS), 0.12);
}

function familyYear(g: GameState, r: RNG) {
  const p = me(g), life = lifeOf(g);
  const rd = RACE_DEFS[p.race];
  // births with the player's spouse
  const sp = p.spouseId !== null ? g.people[p.spouseId] : undefined;
  if (isAlive(sp) && p.childIds.length < 7) {
    const fertile = (x: typeof p) => ageOf(x, g.year) >= RACE_DEFS[x.race].fertility[0] && ageOf(x, g.year) <= RACE_DEFS[x.race].fertility[1];
    const crowd = Math.max(0, 1 - Object.values(g.people).filter((x) => x.deathYear === null).length / 900);
    const lastBirth = p.childIds.map((id) => g.people[id]?.birthYear ?? -999).reduce((a, b) => Math.max(a, b), -999);
    if (fertile(p) && fertile(sp) && g.year - lastBirth >= Math.max(2, Math.round(2 * rd.lifeScale * 0.8)) && r.chance(0.2 * crowd * (life.focus === 'social' ? 1.3 : 1) / Math.pow(rd.lifeScale, 0.85))) {
      const mother = p.gender === 'male' && sp.gender !== 'male' ? sp : p.gender !== 'male' ? p : sp;
      const father = mother === p ? sp : p;
      const child = makeChild(g, r, mother, father, g.year);
      child.notable = true;
      child.cls = p.cls === 'royal' ? 'royal' : p.cls;
      child.kingdomId = p.kingdomId; child.settlementId = p.settlementId;
      if (p.royalOf !== undefined) { child.royalOf = p.royalOf; const k = g.world.kingdoms[p.royalOf]; if (k && !k.royalIds.includes(child.id)) k.royalIds.push(child.id); }
      addRel(life, child.id, 'child', g.year, r, p, child);
      life.flags.newborn = child.id + 1;
      logLife(life, g.year, `${child.first} ${child.last} was born to you and ${sp.first}.`, 'family', 3);
      g.dynasty.rep = clamp(g.dynasty.rep + 0.5, -100, 500);
    }
  }
  // siblings born to the player's parents
  for (const pid of [p.fatherId, p.motherId]) {
    const par = pid !== null ? g.people[pid] : undefined;
    if (!par) continue;
    for (const cid of par.childIds) {
      const c = g.people[cid];
      if (c && c.id !== p.id && c.birthYear === g.year && !findRel(life, cid)) { addRel(life, cid, 'sibling', g.year, r, p, c); logLife(life, g.year, `Your ${c.gender === 'male' ? 'little brother' : 'little sister'} ${c.first} was born.`, 'family', 2); }
    }
  }
  // deaths among relations
  for (const rel of life.relations) {
    const o = g.people[rel.npcId];
    if (o && o.deathYear === g.year) {
      logLife(life, g.year, `${fullName(o)} (${rel.kind}) died of ${o.deathCause ?? 'unknown causes'}.`, 'family', ['father', 'mother', 'spouse', 'child'].includes(rel.kind) ? 3 : 2);
      if (['father', 'mother', 'spouse', 'child', 'sibling'].includes(rel.kind) && !life.flags.mourn) life.flags.mourn = o.id + 1;
      if (rel.kind === 'spouse') { life.flags.widowed = o.id + 1; life.flags.mourn = 0; }
      life.happiness = clamp(life.happiness - (rel.kind === 'spouse' || rel.kind === 'child' ? 18 : 8));
    }
  }
}

export function checkDeath(g: GameState, r: RNG): boolean {
  const p = me(g);
  if (p.deathYear !== null) return true;
  const life = lifeOf(g);
  const eq = ageEq(p, g.year);
  const lowHealth = (Math.max(0, 55 - life.health)) / 1500;
  if (life.health > 0 && !r.chance(deathChance(g, p, lowHealth))) return false;
  const cause = life.deathCause ?? (life.health <= 0 ? 'grievous wounds' : eq > 62 ? 'old age' : r.pick(['a sudden fever', 'a wasting illness', 'a fall', 'a long sickness']));
  die(g, r, cause);
  return true;
}

export function die(g: GameState, r: RNG, cause: string) {
  const p = me(g), life = lifeOf(g);
  const summary = buildSummary(g, cause);
  logLife(life, g.year, `You died of ${cause}, aged ${ageOf(p, g.year)}.`, 'life', 5);
  if (life.fame >= 15 || life.reputation >= 25) addHistory(g, g.year, `${fullName(p)}, ${summary.peakTitle}, died of ${cause}${life.fame >= 40 ? '; the realm mourned' : ''}.`, 'player', life.fame >= 40 ? 3 : 2, p.kingdomId, true);
  g.dynasty.rep = clamp(g.dynasty.rep + Math.round(life.fame / 6 + Math.max(0, life.reputation) / 12 + p.childIds.length * 0.5), -100, 500);
  killPerson(g, r, p, cause); // handles royal succession; estate is distributed by game.succeed
  p.copper = 0;
  g.deathSummary = summary;
  g.pastLives.push(summary);
  if (!g.endingsSeen.includes(summary.ending)) g.endingsSeen.push(summary.ending);
  g.pending = null;
  checkAchievements(g);
}

export function simulateYear(g: GameState, r: RNG): StopReason {
  g.year++;
  updateMarket(g, r);
  simulateKingdoms(g, r);
  simulateNPCs(g, r);
  const p = me(g), life = lifeOf(g);
  const eq = ageEq(p, g.year);
  life.ap = 3;
  growAttrs(p, eq);
  healthAndMood(g, r);
  yearlyEducation(g, r, p, life);
  yearlyCareer(g, r, p, life);
  yearlyMagic(g, r, p, life);
  yearlyEconomy(g, r, p, life);
  yearlyRelations(g, r);
  focusEffects(g, r);
  personalityDevelopment(g, r);
  familyYear(g, r);
  refreshBoard(g, r, p, life);
  if (life.mana < 0) life.mana = 0;
  if (life.health < 15 && eq > 20 && r.chance(0.3)) logLife(life, g.year, 'Your health is failing.', 'health', 2);
  if (checkDeath(g, r)) return 'death';
  checkAchievements(g);
  if (yearlyEvents(g, r)) return 'event';
  // an urgent event may have set a fatal flag
  if (life.health <= 0 && checkDeath(g, r)) return 'death';
  if (life.log.filter((l) => l.year === g.year).length === 0) logLife(life, g.year, 'A quiet year passed.', 'life', 0);
  return 'done';
}

export function advanceYears(g: GameState, years: number): { ran: number; stop: StopReason } {
  const r = new RNG(g.rng);
  let ran = 0;
  let stop: StopReason = 'done';
  const n = Math.max(1, Math.min(10, years));
  if (g.pending) return { ran: 0, stop: 'event' };
  if (g.deathSummary) return { ran: 0, stop: 'death' };
  for (let i = 0; i < n; i++) {
    const s = simulateYear(g, r);
    ran++;
    if (s !== 'done') { stop = s; break; }
  }
  g.rng = r.s;
  return { ran, stop };
}

/** After an action or event: if health has hit zero the character dies. */
export function checkFatal(g: GameState, r: RNG): boolean {
  const p = me(g);
  if (p.deathYear !== null) return true;
  const life = lifeOf(g);
  if (life.health > 0) return false;
  die(g, r, life.deathCause ?? 'grievous wounds');
  return true;
}
