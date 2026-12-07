// ActionEngine: everything the player can actively do between events.
import { CAREERS } from '../data/careers';
import { ITEM_BY_ID, RECIPES, PROPERTY_TYPES } from '../data/items';
import { applyCareer, dropOut, enroll } from './career';
import { runExpedition, refreshBoard, type ExpeditionResult } from './adventure';
import { buyProperty, marketPrice, sellPrice } from './economy';
import { isRelated, marry } from './family';
import { addItem, countItem, equip, removeItem } from './inventory';
import { isSingle } from './lifecycle';
import { learnSpell, practiceSpell, studyForbidden, studySchool } from './magic';
import { adjustRel, compat, findRel, meetSomeone } from './relationships';
import { clamp, type RNG } from './rng';
import { addHistory } from './history';
import type { EduId, GameState, Life, SchoolId } from './types';
import { ageEq, fullName, kingdomOf, lifeOf, logLife, me } from './util';
import { checkAchievements } from './achievements';

export interface ActionResult { ok: boolean; msg: string; deltas?: string[]; card?: { title: string; text: string; deltas: string[] } }
const fail = (msg: string): ActionResult => ({ ok: false, msg });
const done = (msg: string, deltas?: string[]): ActionResult => ({ ok: true, msg, deltas });
const needAP = (life: Life): ActionResult | null => (life.ap < 1 ? fail('You have no actions left this year. Advance time to refresh them.') : null);

export function setFocus(g: GameState, f: Life['focus']): ActionResult { lifeOf(g).focus = f; return done(`Yearly focus: ${f}.`); }
export function setLifestyle(g: GameState, n: number): ActionResult { lifeOf(g).lifestyle = clamp(n, 0, 3); return done('Lifestyle updated.'); }
export function setHousing(g: GameState, h: Life['housing']): ActionResult {
  const life = lifeOf(g);
  if (h === 'owned' && life.property.length === 0) return fail('You do not own any property.');
  if (h === 'family' && ageEq(me(g), g.year) >= 24) return fail('You are too old to live at the family home.');
  life.housing = h; return done('Housing updated.');
}

// ------------------------------------------------------------- items & economy
export function buyItem(g: GameState, id: string): ActionResult {
  const life = lifeOf(g), d = ITEM_BY_ID[id];
  if (!d || !d.shop) return fail('Not for sale.');
  const price = marketPrice(g, id, me(g).kingdomId);
  if (life.copper < price) return fail('You cannot afford that.');
  life.copper -= price; addItem(life, id);
  return done(`Bought ${d.name}.`);
}
export function sellItem(g: GameState, id: string): ActionResult {
  const life = lifeOf(g), d = ITEM_BY_ID[id];
  if (!d || d.cat === 'quest') return fail('That cannot be sold.');
  const st = life.inventory.find((s) => s.id === id);
  if (st?.equipped && st.qty === 1) st.equipped = false;
  if (!removeItem(life, id, 1)) return fail('You do not have that.');
  const price = sellPrice(g, id, me(g).kingdomId);
  life.copper += price;
  return done(`Sold ${d.name}.`);
}
export function equipItem(g: GameState, id: string, on: boolean): ActionResult {
  const life = lifeOf(g);
  if (on) equip(life, id); else { const s = life.inventory.find((x) => x.id === id); if (s) s.equipped = false; }
  return done(on ? 'Equipped.' : 'Unequipped.');
}
export function useItem(g: GameState, r: RNG, id: string): ActionResult {
  const life = lifeOf(g), p = me(g), d = ITEM_BY_ID[id];
  if (!d?.use || countItem(life, id) < 1) return fail('Cannot use that.');
  const deltas: string[] = [];
  if (d.cat === 'book') { const e = needAP(life); if (e) return e; life.ap--; }
  const reads = life.flags['read_' + id] ?? 0;
  const f = d.cat === 'book' ? 1 / (1 + reads * 0.8) : 1;
  const u = d.use;
  if (u.health) { life.health = Math.min(100, life.health + u.health); deltas.push(`+${u.health} Health`); }
  if (u.mana) { life.mana += u.mana; deltas.push(`+${u.mana} Mana`); }
  if (u.attr) for (const [k, v] of Object.entries(u.attr)) { p.attrs[k as keyof typeof p.attrs] = clamp(p.attrs[k as keyof typeof p.attrs] + (v as number)); deltas.push(`+${v} ${k}`); }
  if (u.skill) for (const [k, v] of Object.entries(u.skill)) { const gain = (v as number) * f; life.skills[k as keyof typeof life.skills] = clamp(life.skills[k as keyof typeof life.skills] + gain); deltas.push(`+${gain.toFixed(1)} ${k}`); }
  if (u.mastery && p.school && life.magic.awakened) { life.magic.mastery[p.school] = clamp(life.magic.mastery[p.school] + u.mastery * f); deltas.push(`+${(u.mastery * f).toFixed(1)} mastery`); }
  if (u.forbidden) { life.magic.forbidden = clamp(life.magic.forbidden + u.forbidden); life.magic.corruption = clamp(life.magic.corruption + 6); life.infamy = clamp(life.infamy + 2); deltas.push(`+${u.forbidden} Forbidden knowledge`, '+6 Corruption'); }
  if (d.cat === 'potion') removeItem(life, id, 1); else life.flags['read_' + id] = reads + 1;
  void r;
  return done(`You used ${d.name}.`, deltas);
}
export function craft(g: GameState, r: RNG, recipeId: string): ActionResult {
  const life = lifeOf(g), rec = RECIPES.find((x) => x.id === recipeId);
  if (!rec) return fail('Unknown recipe.');
  const e = needAP(life); if (e) return e;
  if (life.skills[rec.skill] < rec.level) return fail(`Requires ${rec.skill} ${rec.level}.`);
  for (const [id, n] of Object.entries(rec.needs)) if (countItem(life, id) < n) return fail(`Missing ${n}× ${ITEM_BY_ID[id].name}.`);
  life.ap--;
  const chance = clamp(0.6 + (life.skills[rec.skill] - rec.level) / 90, 0.5, 0.97);
  const good = r.chance(chance);
  for (const [id, n] of Object.entries(rec.needs)) removeItem(life, id, good ? n : Math.ceil(n / 2));
  life.skills[rec.skill] = clamp(life.skills[rec.skill] + 0.8);
  if (!good) return fail('The attempt failed and some materials were ruined.');
  addItem(life, rec.out);
  return done(`You crafted ${ITEM_BY_ID[rec.out].name}.`);
}
export function buyProp(g: GameState, kind: (typeof PROPERTY_TYPES)[number]['kind']): ActionResult { return buyProperty(g, lifeOf(g), me(g), kind); }
export function sellProp(g: GameState, id: string): ActionResult {
  const life = lifeOf(g);
  const pr = life.property.find((x) => x.id === id);
  if (!pr) return fail('Not found.');
  life.property = life.property.filter((x) => x !== pr);
  life.copper += Math.round(pr.value * 0.85);
  if (life.property.length === 0 && life.housing === 'owned') life.housing = 'room';
  return done(`Sold ${pr.name}.`);
}
export function tradeVenture(g: GameState, r: RNG, stake: number): ActionResult {
  const life = lifeOf(g);
  const e = needAP(life); if (e) return e;
  if (stake <= 0 || life.copper < stake) return fail('You do not have that much to invest.');
  life.ap--;
  const k = kingdomOf(g, me(g).kingdomId);
  const chance = clamp(0.42 + life.skills.commerce / 190 + (k.wealth - 50) / 400 + me(g).attrs.luck / 600 + k.tradePartners.length * 0.02, 0.2, 0.85);
  life.skills.commerce = clamp(life.skills.commerce + 1);
  if (r.chance(chance)) { const profit = Math.round(stake * r.float(0.12, 0.45)); life.copper += profit; return done(`The venture paid off: +${profit} copper.`, [`+${profit}c`]); }
  const loss = Math.round(stake * r.float(0.25, 0.6)); life.copper -= loss;
  return fail(`The venture soured. You lost ${loss} copper.`);
}
export function restAction(g: GameState): ActionResult { const life = lifeOf(g); const e = needAP(life); if (e) return e; life.ap--; life.health = Math.min(100, life.health + 10); life.happiness = clamp(life.happiness + 4); return done('You rested and recovered.', ['+10 Health', '+4 Happiness']); }
export function workExtra(g: GameState, r: RNG): ActionResult {
  const life = lifeOf(g), p = me(g);
  const e = needAP(life); if (e) return e;
  if (ageEq(p, g.year) < 10) return fail('You are too young to work.');
  life.ap--; const d = CAREERS[p.careerId];
  const pay = Math.round((d.salary[Math.min(p.careerLevel, d.salary.length - 1)] * 100 * 0.12 + 300) * r.float(0.8, 1.3));
  life.copper += pay; life.careerXp += 8; life.health = clamp(life.health - 1);
  return done(`You took extra work: +${pay} copper.`, [`+${pay}c`, '+8 Career progress']);
}
export function trainAction(g: GameState, r: RNG, what: 'body' | 'mind' | 'combat'): ActionResult {
  const life = lifeOf(g), p = me(g);
  const e = needAP(life); if (e) return e;
  life.ap--;
  const deltas: string[] = [];
  if (what === 'body') { for (const k of ['strength', 'agility'] as const) if (r.chance(0.5)) { p.attrs[k] = clamp(p.attrs[k] + 1); if (p.pot) p.pot[k] = clamp(p.pot[k] + 1); deltas.push(`+1 ${k}`); } life.health = clamp(life.health + 2); }
  else if (what === 'mind') { life.skills.scholarship = clamp(life.skills.scholarship + r.float(1.5, 3)); if (r.chance(0.5)) { p.attrs.intelligence = clamp(p.attrs.intelligence + 1); if (p.pot) p.pot.intelligence = clamp(p.pot.intelligence + 1); deltas.push('+1 intelligence'); } deltas.push('+scholarship'); }
  else { life.skills.combat = clamp(life.skills.combat + r.float(1.5, 3.5)); life.health = clamp(life.health - 2); deltas.push('+combat'); }
  return done('You trained hard.', deltas);
}

// ------------------------------------------------------------- career & education
export function doApplyCareer(g: GameState, r: RNG, id: Parameters<typeof applyCareer>[4]): ActionResult {
  const life = lifeOf(g); const e = needAP(life); if (e) return e;
  const res = applyCareer(g, r, me(g), life, id); return res.ok ? done(res.msg) : fail(res.msg);
}
export function quitCareer(g: GameState): ActionResult {
  const p = me(g), life = lifeOf(g);
  if (p.careerId === 'none') return fail('You have no occupation.');
  if (CAREERS[p.careerId].special === 'ruler') return fail('A crown cannot simply be set down.');
  logLife(life, g.year, `You left your work as a ${CAREERS[p.careerId].name.toLowerCase()}.`, 'career');
  const last = life.careerLog[life.careerLog.length - 1]; if (last && last.to === null) last.to = g.year;
  p.careerId = 'none'; p.careerLevel = 0; life.careerXp = 0; life.careerYears = 0;
  return done('You are now between occupations.');
}
export function doEnroll(g: GameState, id: EduId): ActionResult { const res = enroll(g, me(g), lifeOf(g), id); return res.ok ? done(res.msg) : fail(res.msg); }
export function doDropOut(g: GameState): ActionResult { dropOut(g, lifeOf(g)); return done('You left your studies.'); }

// ------------------------------------------------------------- magic
export const doLearnSpell = (g: GameState, r: RNG, id: string): ActionResult => { const x = learnSpell(g, r, me(g), lifeOf(g), id); return x.ok ? done(x.msg) : fail(x.msg); };
export const doPractice = (g: GameState, r: RNG, id: string): ActionResult => { const x = practiceSpell(g, r, me(g), lifeOf(g), id); return x.ok ? done(x.msg) : fail(x.msg); };
export const doStudySchool = (g: GameState, r: RNG, s: SchoolId): ActionResult => { const x = studySchool(g, r, me(g), lifeOf(g), s); return x.ok ? done(x.msg) : fail(x.msg); };
export const doForbidden = (g: GameState, r: RNG): ActionResult => { const x = studyForbidden(g, r, me(g), lifeOf(g)); return x.ok ? done(x.msg) : fail(x.msg); };

// ------------------------------------------------------------- social
export type SocialKind = 'time' | 'gift' | 'confide' | 'help' | 'apologize' | 'lesson' | 'court';
export function social(g: GameState, r: RNG, npcId: number, kind: SocialKind): ActionResult {
  const life = lifeOf(g), p = me(g), o = g.people[npcId];
  const rel = findRel(life, npcId);
  if (!o || !rel) return fail('Unknown person.');
  if (o.deathYear !== null) return fail(`${o.first} has passed away.`);
  const e = needAP(life); if (e) return e;
  const c = compat(p, o);
  life.ap--;
  switch (kind) {
    case 'time': adjustRel(rel, { familiarity: 8, affection: 4 + Math.round(c * 3), trust: 2 }); if (c < -0.2) adjustRel(rel, { conflict: 2 }); return done(`You spent time with ${o.first}.`, ['+familiarity', '+affection']);
    case 'gift': { const cost = 3000; if (life.copper < cost) { life.ap++; return fail('A proper gift costs about 30 silver.'); } life.copper -= cost; adjustRel(rel, { affection: 7, respect: 2, familiarity: 3, conflict: -3 }); return done(`${o.first} was delighted by your gift.`, ['−30s', '+affection']); }
    case 'confide': if (rel.trust < 25 && r.chance(0.35)) { adjustRel(rel, { trust: -8 }); return fail(`${o.first} did not take your confidence well.`); } adjustRel(rel, { trust: 8, familiarity: 4, affection: 2 }); return done(`You confided in ${o.first}; trust deepens.`, ['+trust']);
    case 'help': {
      const can = rel.trust >= 40 && (life.cooldowns['help' + npcId] ?? -1) <= g.year;
      if (!can) { life.ap++; return fail(rel.trust < 40 ? `${o.first} does not trust you enough yet.` : `You already asked ${o.first} for help recently.`); }
      life.cooldowns['help' + npcId] = g.year + 4; const gain = Math.round(Math.max(1000, o.copper * 0.002) * (rel.trust / 60)); life.copper += gain; life.careerXp += 10; adjustRel(rel, { respect: -2 });
      return done(`${o.first} helped you with a loan and a job lead.`, [`+${gain}c`, '+10 Career progress']);
    }
    case 'apologize': adjustRel(rel, { conflict: -16, trust: 3, respect: 1 }); return done(`You made amends with ${o.first}.`, ['−conflict']);
    case 'lesson': {
      if (!['mentor', 'teacher'].includes(rel.kind)) { life.ap++; return fail('Only mentors and teachers give lessons.'); }
      const d = CAREERS[o.careerId]; life.skills[d.primary] = clamp(life.skills[d.primary] + r.float(3, 6)); life.skills.scholarship = clamp(life.skills.scholarship + 1.5); adjustRel(rel, { respect: 3, familiarity: 4 });
      return done(`${o.first} taught you something valuable.`, [`+${d.primary} skill`]);
    }
    case 'court': {
      if (!isSingle(g, p) || !isSingle(g, o)) { life.ap++; return fail('One of you is already married.'); }
      if (isRelated(g, p, o)) { life.ap++; return fail('You are too closely related.'); }
      if (ageEq(p, g.year) < 17 || ageEq(o, g.year) < 17) { life.ap++; return fail('Too young for courtship.'); }
      adjustRel(rel, { affection: 8 + Math.round(c * 4), familiarity: 5, trust: 2 });
      if (rel.affection >= 45 && !['spouse', 'father', 'mother', 'sibling', 'child', 'relative'].includes(rel.kind)) rel.kind = 'lover';
      return done(`You courted ${o.first}.`, ['+affection']);
    }
  }
}
export function propose(g: GameState, r: RNG, npcId: number): ActionResult {
  const life = lifeOf(g), p = me(g), o = g.people[npcId], rel = findRel(life, npcId);
  if (!o || !rel || o.deathYear !== null) return fail('Unavailable.');
  const e = needAP(life); if (e) return e;
  if (!isSingle(g, p)) return fail('You are already married.');
  if (!isSingle(g, o)) return fail(`${o.first} is already married.`);
  if (ageEq(p, g.year) < 18 || ageEq(o, g.year) < 18) return fail('Both of you must be adults.');
  if (isRelated(g, p, o)) return fail('You are related by blood within three generations.');
  if (['father', 'mother', 'sibling', 'child', 'relative', 'student', 'rival'].includes(rel.kind)) return fail('That relationship cannot lead to marriage.');
  life.ap--;
  const chance = clamp(0.1 + (rel.affection + rel.trust) / 220 + compat(p, o) * 0.12 + p.attrs.charisma / 500 - rel.conflict / 300 + (rel.affection < 50 ? -0.3 : 0), 0.03, 0.95);
  if (rel.affection < 55 || rel.trust < 40) { adjustRel(rel, { affection: -4 }); return fail(`${o.first} gently declines: "Not yet. Let us know each other better."`); }
  if (!r.chance(chance)) { adjustRel(rel, { affection: -10, trust: -4 }); life.happiness = clamp(life.happiness - 8); return fail(`${o.first} turns you down. It stings.`); }
  if (p.spouseId !== null) p.exSpouses.push(p.spouseId);
  if (o.spouseId !== null) o.exSpouses.push(o.spouseId);
  marry(p, o);
  rel.kind = 'spouse'; adjustRel(rel, { affection: 10, trust: 8, familiarity: 10, conflict: -20 });
  life.flags.justMarried = 1; life.happiness = clamp(life.happiness + 12);
  o.kingdomId = p.kingdomId; o.settlementId = p.settlementId;
  if (o.cls !== p.cls && ['royal', 'noble'].includes(p.cls)) o.cls = 'noble';
  logLife(life, g.year, `You married ${fullName(o)}.`, 'family', 4);
  if (p.royalOf !== undefined || p.cls === 'royal') addHistory(g, g.year, `${fullName(p)} wed ${fullName(o)}.`, 'ruler', 2, p.kingdomId, true);
  return done(`${o.first} said yes! You are married.`);
}
export function meetNew(g: GameState, r: RNG): ActionResult {
  const life = lifeOf(g); const e = needAP(life); if (e) return e;
  if (ageEq(me(g), g.year) < 5) return fail('You are too young to wander about meeting people.');
  life.ap--;
  const n = meetSomeone(g, r, 'friend');
  const rel = findRel(life, n.id)!; adjustRel(rel, { familiarity: 10, affection: 6, trust: 4 });
  return done(`You met ${fullName(n)}, a ${n.traits[0] ?? 'quiet'} person.`);
}

// ------------------------------------------------------------- adventure & travel
export function joinGuild(g: GameState): ActionResult {
  const life = lifeOf(g), p = me(g);
  if (life.guild) return fail('You already belong to a guild.');
  if (ageEq(p, g.year) < 16) return fail('You must be 16 to join.');
  if (life.copper < 10000) return fail('The registration fee is 1 gold.');
  life.copper -= 10000;
  life.guild = { name: `${g.world.settlements[p.settlementId].name} Adventurers' Guild`, rank: 0 };
  logLife(life, g.year, 'You joined the Adventurers\' Guild.', 'adventure', 2);
  return done('You are now a Copper-rank adventurer.');
}
export function expedition(g: GameState, r: RNG, opts: { featureId?: number; questId?: string; approach: 'careful' | 'bold' | 'stealth' }): ActionResult & { exp?: ExpeditionResult } {
  const life = lifeOf(g), p = me(g);
  const e = needAP(life); if (e) return e;
  if (life.expedition === g.year) return fail('You have already mounted an expedition this year.');
  if (ageEq(p, g.year) < 13) return fail('You are too young for such perils.');
  if (life.health < 25) return fail('You are too hurt to go. Rest first.');
  refreshBoard(g, r, p, life);
  const res = runExpedition(g, r, p, life, opts);
  checkAchievements(g);
  return { ok: res.outcome === 'triumph' || res.outcome === 'success', msg: res.text, deltas: res.deltas, exp: res, card: { title: res.title, text: res.text, deltas: res.deltas } };
}
export function relocate(g: GameState, r: RNG, kingdomId: number): ActionResult {
  const life = lifeOf(g), p = me(g);
  const k = g.world.kingdoms[kingdomId];
  if (!k || !k.alive) return fail('That realm no longer exists.');
  if (k.id === p.kingdomId) return fail('You already live there.');
  if (p.cls === 'royal' && g.world.kingdoms[p.kingdomId].rulerId === p.id) return fail('A ruler cannot leave the throne.');
  const e = needAP(life); if (e) return e;
  const cost = 6000;
  if (life.copper < cost) return fail('The journey costs 60 silver.');
  const ss = g.world.settlements.filter((s) => s.kingdomId === k.id);
  if (!ss.length) return fail('No settlements to settle in.');
  life.ap--; life.copper -= cost;
  const s = r.weighted(ss, (x) => x.pop) ?? ss[0];
  p.kingdomId = k.id; p.settlementId = s.id;
  if (life.housing === 'owned') life.housing = 'room';
  for (const rel of life.relations) { const o = g.people[rel.npcId]; if (o && o.kingdomId !== k.id && !['spouse', 'child'].includes(rel.kind)) rel.familiarity = clamp(rel.familiarity - 12); }
  logLife(life, g.year, `You moved to ${s.name} in ${k.name}.`, 'life', 2);
  return done(`You settled in ${s.name}, ${k.name}.`);
}
export function useTitleOf(): void { /* reserved */ }
