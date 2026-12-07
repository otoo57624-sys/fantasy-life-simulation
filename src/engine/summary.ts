// Life summaries and succession (generational play).
import { CAREERS } from '../data/careers';
import { ITEM_BY_ID } from '../data/items';
import { ACHIEVEMENTS, determineEnding } from './achievements';
import { careerTitle } from './career';
import { classRank, createPerson, newLife } from './character';
import { describeKin, livingDescendants } from './family';
import { isAlive } from './lifecycle';
import { addRel } from './relationships';
import { RNG, clamp } from './rng';
import { SCHOOLS, type GameState, type LifeSummary, type Person } from './types';
import { ageEq, ageOf, fullName, lifeOf, logLife, me } from './util';
import { addHistory } from './history';

export function buildSummary(g: GameState, cause: string): LifeSummary {
  const p = me(g), life = lifeOf(g);
  const ending = determineEnding(g, cause);
  const peak = life.careerLog.reduce<{ c: string; l: number } | null>((b, x) => (b && b.l >= x.peak ? b : { c: x.career, l: x.peak }), null);
  const peakTitle = peak ? CAREERS[peak.c as keyof typeof CAREERS].levels[Math.min(peak.l, 4)] : 'Commoner';
  const spouses = [...p.exSpouses, ...(p.spouseId !== null ? [p.spouseId] : [])].map((id) => g.people[id]).filter(Boolean).map(fullName);
  const top = [...life.relations].sort((a, b) => b.affection + b.trust - (a.affection + a.trust)).slice(0, 5).map((r) => g.people[r.npcId]).filter(Boolean).map((o) => `${fullName(o)} (${describeKin(g, p, o)})`);
  const prop = life.property.reduce((a, x) => a + x.value, 0);
  return {
    personId: p.id, name: fullName(p), race: p.race, birthYear: p.birthYear, deathYear: g.year, age: ageOf(p, g.year), cause, ending: ending.name, endingText: ending.text,
    career: p.careerId, careerTitle: careerTitle(p), peakTitle, kingdom: g.world.kingdoms[p.kingdomId]?.name ?? 'Etheria', feats: [...life.feats], spouse: spouses,
    children: p.childIds.map((id) => g.people[id]).filter(Boolean).map((c) => `${fullName(c)} (${c.deathYear === null ? 'living' : 'deceased'})`), fame: Math.round(life.fame), wealth: life.copper + prop,
    achievements: ACHIEVEMENTS.filter((a) => g.achievements[a.id] !== undefined).map((a) => a.name), contributions: g.history.filter((h) => h.player && h.year >= p.birthYear).slice(-8).map((h) => `YD ${h.year}: ${h.text}`),
    relationsTop: top, generation: g.dynasty.generations, successors: [],
  };
}

export interface Successor { person: Person; label: string; share: number }
export function eligibleSuccessors(g: GameState): Successor[] {
  const p = me(g);
  const out = new Map<number, Successor>();
  const add = (x: Person | undefined, label: string) => { if (x && isAlive(x) && x.id !== p.id && !out.has(x.id)) out.set(x.id, { person: x, label, share: 0 }); };
  for (const id of p.childIds) add(g.people[id], describeKin(g, p, g.people[id] ?? p));
  for (const d of livingDescendants(g, p)) add(d, 'Descendant');
  if (p.spouseId !== null) add(g.people[p.spouseId], 'Spouse');
  for (const par of [p.fatherId, p.motherId]) {
    const pp = par !== null ? g.people[par] : undefined;
    if (!pp) continue;
    for (const sid of pp.childIds) { const s = g.people[sid]; add(s, describeKin(g, p, s ?? p)); if (s) for (const nid of s.childIds) add(g.people[nid], 'Nephew/Niece'); }
  }
  return [...out.values()].filter((s) => ageOf(s.person, g.year) < 400).sort((a, b) => Number(b.label.match(/Son|Daughter|Child/) !== null) - Number(a.label.match(/Son|Daughter|Child/) !== null) || a.person.birthYear - b.person.birthYear);
}

/** Convert an NPC into the next playable character, passing on wealth, property, heirlooms and reputation. */
export function continueAs(g: GameState, r: RNG, heirId: number): void {
  const old = me(g), oldLife = lifeOf(g);
  const heir = g.people[heirId];
  if (!heir || !isAlive(heir) || !g.deathSummary) throw new Error('Invalid successor');
  // estate
  let cash = oldLife.copper;
  const props = [...oldLife.property];
  while (cash < 0 && props.length) cash += props.pop()!.value * 0.8;
  cash = Math.max(0, cash);
  const others = eligibleSuccessors(g).filter((s) => s.person.id !== heirId && ['Son', 'Daughter', 'Child', 'Spouse'].includes(s.label));
  const heirShare = others.length ? Math.round(cash * 0.65) : cash;
  for (const o of others) o.person.copper += Math.round((cash - heirShare) / others.length);
  // build the heir's life
  const eq = ageEq(heir, g.year);
  const life = newLife(r, heir);
  life.copper = heirShare + Math.round(heir.copper * 0.3);
  heir.copper = Math.round(heir.copper * 0.7);
  life.property = props;
  for (const s of oldLife.inventory) {
    const d = ITEM_BY_ID[s.id];
    if (d && (['artifact', 'collectible', 'weapon', 'armor', 'book', 'clothing'] as string[]).includes(d.cat) && s.id !== 'commoner-clothes') life.inventory.push({ id: s.id, qty: s.qty });
  }
  life.reputation = Math.round(clamp(oldLife.reputation * 0.4 + g.dynasty.rep * 0.1, -50, 60));
  life.fame = Math.round(oldLife.fame * 0.2);
  life.titles = oldLife.titles.filter((t) => /Founder/.test(t)).map((t) => `Heir of ${t}`);
  life.housing = props.length ? 'owned' : eq < 20 ? 'family' : 'room';
  // skills by upbringing
  for (const k of Object.keys(life.skills) as (keyof typeof life.skills)[]) life.skills[k] = Math.min(40, Math.round(life.skills[k] + Math.max(0, eq - 8) * 0.7));
  const cd = CAREERS[heir.careerId];
  if (heir.careerId !== 'none') { life.skills[cd.primary] += 8 + heir.careerLevel * 10; life.careerLog.push({ career: heir.careerId, from: g.year - Math.round(eq * 0.2), to: null, peak: heir.careerLevel }); }
  if (eq >= 8) life.edu.completed.push('village');
  if (heir.edu !== 'none') life.edu.completed.push(heir.edu);
  if (heir.school && eq >= 14) {
    life.magic.awakened = true;
    life.magic.mastery[heir.school] = Math.round(Math.min(60, heir.affinity * 0.5 * Math.min(1, eq / 40)));
    life.magic.control = Math.round(heir.affinity * 0.3 * Math.min(1, eq / 30));
    life.mana = 0;
  }
  life.health = clamp(95 - Math.max(0, eq - 50), 40, 100);
  life.happiness = 55;
  heir.life = life;
  heir.cls = classRank(old.cls) >= 6 && heir.cls !== 'royal' ? old.cls : heir.cls;
  // relations
  const add = (id: number | null, kind: Parameters<typeof addRel>[2]) => { const o = id !== null ? g.people[id] : undefined; if (o && o.id !== heir.id) addRel(life, o.id, kind, g.year, r, heir, o); };
  add(heir.fatherId, 'father'); add(heir.motherId, 'mother'); add(heir.spouseId, 'spouse');
  for (const c of heir.childIds) add(c, 'child');
  const par = [heir.fatherId, heir.motherId].map((id) => (id !== null ? g.people[id] : undefined));
  for (const pp of par) if (pp) for (const s of pp.childIds) if (s !== heir.id) add(s, 'sibling');
  for (const pp of par) if (pp) for (const gp of [pp.fatherId, pp.motherId]) if (gp !== null && g.people[gp] && isAlive(g.people[gp])) add(gp, 'relative');
  // pass friends on at lower familiarity: the heir knows the family circle
  for (const rel of oldLife.relations) {
    const o = g.people[rel.npcId];
    if (o && isAlive(o) && ['friend', 'mentor', 'ally'].includes(rel.kind) && r.chance(0.5) && o.id !== heir.id) { const nr = addRel(life, o.id, rel.kind === 'mentor' ? 'friend' : rel.kind, g.year, r, heir, o); nr.familiarity = Math.max(20, nr.familiarity - 20); }
  }
  const prevId = g.playerId;
  g.playerId = heir.id;
  g.lineage.push(heir.id);
  g.dynasty.generations++;
  g.deathSummary = null;
  g.pastLives[g.pastLives.length - 1].successors = [heir.id];
  const k = g.world.kingdoms[heir.kingdomId];
  logLife(life, g.year, `Your story begins at age ${ageOf(heir, g.year)}, heir to ${fullName(old)}'s legacy${life.copper > 0 ? ` and ${Math.round(life.copper / 100)} silver` : ''}.`, 'legacy', 4);
  if (k && k.rulerId === heir.id) { logLife(life, g.year, `You rule ${k.name} as ${heir.title ?? 'sovereign'}.`, 'career', 5); life.feats.push(`Ruled ${k.name}`); }
  g.dynasty.rep = clamp(g.dynasty.rep, -100, 500);
  addHistory(g, g.year, `${fullName(heir)} took up the legacy of ${fullName(g.people[prevId])}.`, 'player', 1, heir.kingdomId, true);
  checkInvariants(g);
}

/** Start a brand-new bloodline in the same world (used when no heir exists or the player chooses to). */
export function startNewBloodline(g: GameState, r: RNG, create: (g: GameState, r: RNG) => Person): void {
  const p = create(g, r);
  g.playerId = p.id;
  g.lineage = [p.id];
  g.dynasty = { name: p.last, rep: 0, generations: 1, heirlooms: [], origin: p.last };
  g.deathSummary = null;
  const life = p.life!;
  logLife(life, g.year, `You were born in ${g.world.settlements[p.settlementId]?.name ?? 'Etheria'}. A new bloodline begins.`, 'life', 4);
}

export function checkInvariants(g: GameState) {
  const p = g.people[g.playerId];
  if (!p || !p.life) throw new Error('Invariant: player missing');
  void SCHOOLS; void createPerson;
}
