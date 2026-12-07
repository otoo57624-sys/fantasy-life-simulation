// Lifecycle: mortality, death handling, royal succession.
import { RACE_DEFS } from '../data/races';
import { CAREERS } from '../data/careers';
import type { GameState, Kingdom, Person } from './types';
import { createPerson } from './character';
import { addHistory } from './history';
import { clamp, type RNG } from './rng';
import { ageEq, ageOf, fullName, logLife } from './util';
import { rulerCareer, rulerTitle } from './world';

export const isAlive = (p: Person | undefined): p is Person => !!p && p.deathYear === null;
export function isSingle(g: GameState, p: Person): boolean {
  return p.spouseId === null || !isAlive(g.people[p.spouseId]);
}

export function atWar(g: GameState, kid: number): boolean {
  return g.world.wars.some((w) => w.a === kid || w.b === kid);
}

/** Yearly chance of death for any person (health modifies only the player, passed as extra). */
export function deathChance(g: GameState, p: Person, healthPenalty = 0): number {
  const eq = ageEq(p, g.year);
  const age = ageOf(p, g.year);
  let c: number;
  if (age < 1) c = 0.03;
  else if (eq < 12) c = 0.004;
  else if (eq < 45) c = 0.0025;
  else if (eq < 60) c = 0.008;
  else c = 0.01 * Math.exp((eq - 60) / 8.5);
  const k = g.world.kingdoms[p.kingdomId];
  if (k && eq > 15 && eq < 55) {
    if (atWar(g, k.id) && (p.careerId === 'soldier' || p.careerId === 'knight' || p.careerId === 'general')) c += 0.012;
    else if (atWar(g, k.id)) c += 0.002;
    if (k.crisis?.kind === 'plague') c += 0.008;
    if (k.crisis?.kind === 'famine') c += 0.003;
  }
  if (p.careerId === 'adventurer' || p.careerId === 'assassin' || p.careerId === 'explorer') c += 0.005;
  return clamp(c + healthPenalty, 0, 1);
}

export function refreshHeir(g: GameState, k: Kingdom) {
  const ruler = k.rulerId !== null ? g.people[k.rulerId] : undefined;
  if (!ruler) { k.heirId = null; return; }
  const cur = k.heirId !== null ? g.people[k.heirId] : undefined;
  if (isAlive(cur) && cur.id !== ruler.id) return;
  const kids = ruler.childIds.map((id) => g.people[id]).filter(isAlive).sort((a, b) => a.birthYear - b.birthYear);
  if (kids.length) { k.heirId = kids[0].id; return; }
  const kin = k.royalIds.map((id) => g.people[id]).filter((p) => isAlive(p) && p.id !== ruler.id && ageEq(p, g.year) >= 12).sort((a, b) => a.birthYear - b.birthYear);
  k.heirId = kin.length ? kin[0].id : null;
}

export function killPerson(g: GameState, r: RNG, p: Person, cause: string) {
  if (p.deathYear !== null) return;
  p.deathYear = g.year;
  p.deathCause = cause;
  // estate: children share, else spouse
  if (p.copper > 0) {
    const kids = p.childIds.map((id) => g.people[id]).filter(isAlive);
    const sp = p.spouseId !== null ? g.people[p.spouseId] : undefined;
    const heirs = kids.length ? kids : isAlive(sp) ? [sp] : [];
    for (const h of heirs) h.copper += Math.round(p.copper / heirs.length);
    p.copper = 0;
  }
  const k = g.world.kingdoms[p.kingdomId];
  if (k && k.rulerId === p.id) succeed(g, r, k, cause);
  else if (k && k.heirId === p.id) refreshHeir(g, k);
  else if (p.notable && p.careerLevel >= 3 && !p.royalOf && r.chance(0.5)) addHistory(g, g.year, `${fullName(p)}, ${CAREERS[p.careerId].levels[Math.min(4, p.careerLevel)]} of ${k?.name ?? 'the realm'}, died of ${cause}.`, 'ruler', 1, p.kingdomId);
}

/** Choose a new ruler after the previous one died or was deposed. */
export function succeed(g: GameState, r: RNG, k: Kingdom, cause: string, deposed = false) {
  const old = k.rulerId !== null ? g.people[k.rulerId] : undefined;
  const year = g.year;
  const cur = k.rulerLog[k.rulerLog.length - 1];
  if (cur && cur.to === null) { cur.to = year; cur.note = deposed ? `Deposed (${cause}).` : `Died of ${cause}.`; }
  const hereditary = k.government === 'monarchy' || k.government === 'empire' || k.government === 'citystate';
  let heir = k.heirId !== null ? g.people[k.heirId] : undefined;
  if (!isAlive(heir) || heir.id === old?.id) heir = undefined;
  // claimants: any adult royal
  const claimants = k.royalIds.map((id) => g.people[id]).filter((p) => isAlive(p) && p.id !== old?.id && ageEq(p, year) >= 16);
  let newRuler: Person | undefined;
  let dispute = false;
  let newDynasty = false;
  if (hereditary && heir && ageEq(heir, year) >= 10) {
    newRuler = heir;
    dispute = claimants.filter((c) => c.id !== heir!.id && c.traits.includes('ambitious') && ageEq(c, year) > ageEq(heir!, year)).length > 0 && r.chance(0.45);
  } else if (hereditary && claimants.length) {
    newRuler = claimants.sort((a, b) => a.birthYear - b.birthYear)[0];
    dispute = claimants.length > 1 && r.chance(0.35);
  } else {
    // elected / council / usurper
    const pool = Object.values(g.people).filter((p) => isAlive(p) && p.kingdomId === k.id && p.notable && ageEq(p, year) >= 24 && ageEq(p, year) < 68 && p.id !== old?.id);
    newRuler = r.weighted(pool, (p) => 1 + p.attrs.leadership + p.attrs.charisma + (p.careerId === 'general' ? 30 : 0) + (k.government === 'theocracy' && p.careerId === 'priest' ? 80 : 0) + (k.government === 'magocracy' && p.careerId === 'mage' ? 80 : 0));
    if (!newRuler) {
      newRuler = createPerson(g, r, { race: k.mainRace, birthYear: year - Math.round(r.int(28, 55) * RACE_DEFS[k.mainRace].lifeScale), kingdomId: k.id, settlementId: k.capitalId, cls: 'noble', notable: true });
    }
    newDynasty = true;
    dispute = r.chance(0.2);
  }
  if (!newRuler) return;
  newRuler.cls = 'royal';
  newRuler.royalOf = k.id;
  newRuler.careerId = rulerCareer(k, newRuler.gender);
  newRuler.careerLevel = 1;
  newRuler.title = rulerTitle(k, newRuler.gender);
  newRuler.kingdomId = k.id;
  newRuler.settlementId = k.capitalId;
  newRuler.copper = Math.max(newRuler.copper, 40000000);
  if (newDynasty) { k.dynasty = k.government === 'republic' || k.government === 'oligarchy' ? `${newRuler.last} Faction` : `House ${newRuler.last}`; }
  k.rulerId = newRuler.id;
  if (!k.royalIds.includes(newRuler.id)) k.royalIds.push(newRuler.id);
  k.heirId = null;
  refreshHeir(g, k);
  k.rulerLog.push({ name: fullName(newRuler), title: newRuler.title, from: year, to: null, note: dispute ? 'Succession was disputed.' : 'Current ruler.' });
  if (dispute) {
    k.stability = clamp(k.stability - r.int(8, 18));
    k.crisis = { kind: 'succession', until: year + r.int(1, 3) };
  } else k.stability = clamp(k.stability - 2);
  const verb = deposed ? `${old ? fullName(old) : 'The ruler'} was deposed (${cause}); ` : `${old ? old.title ?? 'The ruler' : 'The ruler'}${old ? ' ' + fullName(old) : ''} of ${k.name} died of ${cause}; `;
  addHistory(g, year, `${verb}${newRuler.title} ${fullName(newRuler)} took the ${k.government === 'tribal' ? 'banner' : 'seat of power'}${dispute ? ' amid a bitter succession dispute' : ''}${newDynasty ? `, founding ${k.dynasty}` : ''}.`, 'ruler', 3, k.id, newRuler.id === g.playerId || old?.id === g.playerId);
  if (newRuler.id === g.playerId && newRuler.life) {
    logLife(newRuler.life, year, `You are ${newRuler.title === 'Queen' ? 'crowned' : 'invested'} as ${newRuler.title} of ${k.name}.`, 'career', 5);
    newRuler.life.feats.push(`Became ${newRuler.title} of ${k.name}`);
    newRuler.life.titles.push(`${newRuler.title} of ${k.name}`);
  }
}
