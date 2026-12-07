// Outcome engine: event context, declarative effects, stat checks.
import { ITEM_BY_ID } from '../data/items';
import { RARE_ABILITIES, SCHOOL_DEFS } from '../data/magic';
import { combatPower, scholarPower } from './adventure';
import { effAttr, effSkill, addItem } from './inventory';
import { magicPower, maxMana } from './magic';
import { addRel, adjustRel, type RelStat } from './relationships';
import { addHistory } from './history';
import { clamp, type RNG } from './rng';
import { CAREER_IDS, type AttrId, type CareerId, type EventCat, type GameState, type Kingdom, type Life, type LifeStage, type Person, type RelKind, type Settlement, type SkillId, type TraitId } from './types';
import { ageEq, ageOf, fmtMoney, kingdomOf, settlementOf, stageOfEq } from './util';
import { CAREERS } from '../data/careers';
import { setCareer } from './career';

export type StatKey = AttrId | SkillId | 'magic' | 'power' | 'scholar';
export interface Fx {
  attrs?: Partial<Record<AttrId, number>>; skills?: Partial<Record<SkillId, number>>;
  health?: number; happiness?: number; copper?: number; rep?: number; fame?: number; infamy?: number;
  trait?: TraitId; dropTrait?: TraitId; flags?: Record<string, number>;
  rel?: Partial<Record<RelStat, number>>; relKind?: RelKind;
  item?: string | string[]; mastery?: number; control?: number; forbidden?: number; corruption?: number; careerXp?: number;
  kingdom?: { stability?: number; wealth?: number; military?: number; reputation?: number };
  hist?: { text: string; sig?: number }; feat?: string; die?: string; rare?: string; famRep?: number; career?: CareerId; careerLevel?: number; title?: string;
}
export interface Ctx {
  g: GameState; r: RNG; p: Person; life: Life; k: Kingdom; s: Settlement; year: number; age: number; eq: number; stage: LifeStage;
  npc?: Person; x: Record<string, number | string>;
}
export interface Outcome { text: string | ((c: Ctx) => string); fx?: Fx; run?: (c: Ctx) => string[] | void }
export interface Choice { label: string; hint?: string; when?: (c: Ctx) => boolean; why?: string; stat?: { k: StatKey; dc: number }; ok: Outcome; fail?: Outcome }
export interface EventTemplate {
  id: string; cat: EventCat; title: string | ((c: Ctx) => string); minAge?: number; maxAge?: number;
  weight: number | ((c: Ctx) => number); cooldown?: number; once?: boolean; when?: (c: Ctx) => boolean; setup?: (c: Ctx) => void;
  text: string | ((c: Ctx) => string); choices: Choice[]; auto?: boolean; hist?: number; flags?: string[];
}

export function makeCtx(g: GameState, r: RNG, npcId: number | null = null, x: Record<string, number | string> = {}): Ctx {
  const p = g.people[g.playerId];
  if (!p.life) throw new Error('no life');
  const eq = ageEq(p, g.year);
  return { g, r, p, life: p.life, k: kingdomOf(g, p.kingdomId), s: settlementOf(g, p.settlementId), year: g.year, age: ageOf(p, g.year), eq, stage: stageOfEq(eq), npc: npcId !== null ? g.people[npcId] : undefined, x };
}
export const has = (c: Ctx, t: TraitId) => c.p.traits.includes(t);
export const flag = (c: Ctx, f: string) => c.life.flags[f] ?? 0;

const TRAIT_STAT: Partial<Record<TraitId, Partial<Record<string, number>>>> = {
  brave: { power: 5, survival: 2 }, cautious: { survival: 3, stealth: 2 }, charismatic: { charisma: 6, diplomacy: 6, commerce: 3 }, intelligent: { intelligence: 5, scholarship: 5, scholar: 5 },
  ruthless: { power: 3, stealth: 3 }, kind: { medicine: 3, faith: 3 }, disciplined: { discipline: 5, craft: 3, command: 3 }, curious: { scholarship: 3, scholar: 3, arcana: 2 }, arrogant: { leadership: 3, command: 3 },
  compassionate: { medicine: 5, faith: 4 }, mysterious: { stealth: 4, arcana: 3 }, ambitious: { leadership: 3 }, greedy: { commerce: 4 }, loyal: { command: 2 }, rebellious: { stealth: 2, agility: 2 },
};
export function statValue(c: Ctx, k: StatKey): number {
  let v: number;
  if (k === 'magic') v = magicPower(c.p, c.life);
  else if (k === 'power') v = combatPower(c.p, c.life);
  else if (k === 'scholar') v = scholarPower(c.p, c.life);
  else if (k in c.life.skills) v = effSkill(c.life, k as SkillId);
  else v = effAttr(c.p, c.life, k as AttrId);
  for (const t of c.p.traits) v += TRAIT_STAT[t]?.[k] ?? 0;
  return v;
}
export function checkChance(c: Ctx, st: { k: StatKey; dc: number }): number {
  return clamp(0.5 + (statValue(c, st.k) - st.dc) / 90 + (c.p.attrs.luck - 50) / 500, 0.05, 0.95);
}
export function chanceLabel(ch: number): string {
  return ch > 0.85 ? 'Very likely' : ch > 0.65 ? 'Likely' : ch > 0.4 ? 'Uncertain' : ch > 0.2 ? 'Risky' : 'Long odds';
}

const sgn = (n: number) => (n >= 0 ? '+' : '') + (Math.round(n * 10) / 10);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function applyFx(c: Ctx, fx?: Fx): string[] {
  const d: string[] = [];
  if (!fx) return d;
  const { p, life, g } = c;
  if (fx.attrs) for (const [k, v] of Object.entries(fx.attrs) as [AttrId, number][]) {
    const before = p.attrs[k]; p.attrs[k] = clamp(p.attrs[k] + v, 1, 100);
    if (p.pot) p.pot[k] = clamp(p.pot[k] + v, 1, 100);
    if (p.attrs[k] !== before) d.push(`${sgn(p.attrs[k] - before)} ${cap(k === 'magicPotential' ? 'Magical Potential' : k)}`);
  }
  if (fx.skills) for (const [k, v] of Object.entries(fx.skills) as [SkillId, number][]) { life.skills[k] = clamp(life.skills[k] + v); d.push(`${sgn(v)} ${cap(k)} skill`); }
  if (fx.health) { life.health = clamp(life.health + fx.health, -20, 100); d.push(`${sgn(fx.health)} Health`); }
  if (fx.happiness) { life.happiness = clamp(life.happiness + fx.happiness); d.push(`${sgn(fx.happiness)} Happiness`); }
  if (fx.copper) { life.copper += Math.round(fx.copper); d.push(`${fx.copper > 0 ? '+' : '−'}${fmtMoney(Math.abs(fx.copper))}`); }
  if (fx.rep) { life.reputation = clamp(life.reputation + fx.rep, -100, 100); d.push(`${sgn(fx.rep)} Reputation`); }
  if (fx.fame) { life.fame = clamp(life.fame + fx.fame); d.push(`${sgn(fx.fame)} Fame`); }
  if (fx.infamy) { life.infamy = clamp(life.infamy + fx.infamy); d.push(`${sgn(fx.infamy)} Infamy`); }
  if (fx.famRep) { g.dynasty.rep = clamp(g.dynasty.rep + fx.famRep, -100, 500); d.push(`${sgn(fx.famRep)} Family reputation`); }
  if (fx.trait && !p.traits.includes(fx.trait)) { p.traits = [...p.traits, fx.trait].slice(-4); d.push(`Trait gained: ${cap(fx.trait)}`); }
  if (fx.dropTrait && p.traits.includes(fx.dropTrait)) { p.traits = p.traits.filter((t) => t !== fx.dropTrait); d.push(`Trait lost: ${cap(fx.dropTrait)}`); }
  if (fx.flags) for (const [k, v] of Object.entries(fx.flags)) life.flags[k] = v === 0 ? 0 : (v === 1 ? 1 : v);
  if (fx.rel && c.npc) {
    const rel = addRel(life, c.npc.id, fx.relKind ?? 'friend', g.year, c.r, p, c.npc);
    if (fx.relKind && !['father', 'mother', 'sibling', 'spouse', 'child'].includes(rel.kind)) rel.kind = fx.relKind;
    adjustRel(rel, fx.rel);
    d.push(`${c.npc.first}: ${Object.entries(fx.rel).map(([k, v]) => `${sgn(v as number)} ${k}`).join(', ')}`);
  } else if (fx.relKind && c.npc) { addRel(life, c.npc.id, fx.relKind, g.year, c.r, p, c.npc); d.push(`${c.npc.first} is now your ${fx.relKind}`); }
  if (fx.item) for (const id of Array.isArray(fx.item) ? fx.item : [fx.item]) { addItem(life, id); d.push(`Gained: ${ITEM_BY_ID[id]?.name ?? id}`); }
  if (fx.mastery && p.school) { life.magic.mastery[p.school] = clamp(life.magic.mastery[p.school] + fx.mastery); d.push(`${sgn(fx.mastery)} ${SCHOOL_DEFS[p.school].name} mastery`); }
  if (fx.control) { life.magic.control = clamp(life.magic.control + fx.control); d.push(`${sgn(fx.control)} Magical control`); }
  if (fx.forbidden) { life.magic.forbidden = clamp(life.magic.forbidden + fx.forbidden); d.push(`${sgn(fx.forbidden)} Forbidden knowledge`); }
  if (fx.corruption) { life.magic.corruption = clamp(life.magic.corruption + fx.corruption); d.push(`${sgn(fx.corruption)} Corruption`); }
  if (fx.careerXp) { life.careerXp += fx.careerXp; d.push(`${sgn(fx.careerXp)} Career progress`); }
  if (fx.rare && !life.magic.rare.includes(fx.rare) && RARE_ABILITIES[fx.rare]) { life.magic.rare.push(fx.rare); p.rare = [...p.rare, fx.rare]; d.push(`Rare ability: ${RARE_ABILITIES[fx.rare].name}`); }
  if (fx.career && CAREER_IDS.includes(fx.career)) { setCareer(g, p, life, fx.career, fx.careerLevel ?? 0); d.push(`New occupation: ${CAREERS[fx.career].name}`); }
  if (fx.title) { life.titles.push(fx.title); d.push(`Title: ${fx.title}`); }
  if (fx.kingdom) {
    const k = c.k;
    if (fx.kingdom.stability) k.stability = clamp(k.stability + fx.kingdom.stability);
    if (fx.kingdom.wealth) k.wealth = clamp(k.wealth + fx.kingdom.wealth);
    if (fx.kingdom.military) k.military = clamp(k.military + fx.kingdom.military);
    if (fx.kingdom.reputation) k.reputation = clamp(k.reputation + fx.kingdom.reputation);
    d.push(`${k.name} is affected by your actions`);
  }
  if (fx.feat && !life.feats.includes(fx.feat)) life.feats.push(fx.feat);
  if (fx.hist) addHistory(g, g.year, fx.hist.text, 'player', fx.hist.sig ?? 3, p.kingdomId, true);
  if (fx.die) { life.health = -50; life.deathCause = fx.die; d.push('Fatal'); }
  if (p.life) life.mana = Math.min(life.mana, maxMana(p, life) || 0);
  return d;
}
