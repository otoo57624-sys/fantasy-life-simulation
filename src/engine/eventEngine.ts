// EventEngine: selection (age, requirements, cooldowns, weights), triggering and resolution.
import { EVENTS_A } from '../data/eventsA';
import { EVENTS_B } from '../data/eventsB';
import { ambientEvents, careerEvents, crisisPersonalEvents, faithEvents, lifeEvents, locationEvents, monsterEvents, raceEvents, schoolEvents } from '../data/eventsGen';
import { applyFx, checkChance, makeCtx, type Choice, type Ctx, type EventTemplate, type Outcome } from './effects';
import { addHistory } from './history';
import { RNG } from './rng';
import type { EventCat, GameState, LogEntry, PendingEvent, ResultCard } from './types';
import { logLife } from './util';

export const ALL_EVENTS: EventTemplate[] = [
  ...EVENTS_A, ...EVENTS_B, ...careerEvents(), ...schoolEvents(), ...monsterEvents(), ...raceEvents(), ...faithEvents(), ...locationEvents(), ...lifeEvents(), ...ambientEvents(), ...crisisPersonalEvents(),
];
export const EVENT_BY_ID: Record<string, EventTemplate> = Object.fromEntries(ALL_EVENTS.map((e) => [e.id, e]));

const KIND: Record<EventCat, LogEntry['kind']> = {
  Birth: 'family', Childhood: 'family', Education: 'edu', Friendship: 'social', Family: 'family', Romance: 'social', Career: 'career', Magic: 'magic', Adventure: 'adventure', Politics: 'world',
  Religion: 'life', Economics: 'money', Conflict: 'world', History: 'world', Discovery: 'adventure', Dilemma: 'life', 'Old Age': 'life', Legacy: 'legacy',
};
const FOCUS_BOOST: Record<string, EventCat[]> = {
  adventure: ['Adventure', 'Discovery'], magic: ['Magic'], study: ['Education', 'Discovery'], social: ['Friendship', 'Romance', 'Family'], work: ['Career', 'Economics'], train: ['Adventure', 'Conflict'], rest: ['Family', 'Old Age'], balanced: [],
};

const text = (v: string | ((c: Ctx) => string), c: Ctx) => (typeof v === 'function' ? v(c) : v);

function eligible(c: Ctx, t: EventTemplate, auto: boolean): boolean {
  if (!!t.auto !== auto) return false;
  if (c.eq < (t.minAge ?? 0) || c.eq > (t.maxAge ?? 200)) return false;
  if ((c.life.cooldowns[t.id] ?? -9999) > c.year) return false;
  if (t.once && c.life.flags['seen_' + t.id]) return false;
  try { if (t.when && !t.when(c)) return false; } catch { return false; }
  return true;
}
function weightOf(c: Ctx, t: EventTemplate): number {
  let w = typeof t.weight === 'function' ? t.weight(c) : t.weight;
  if (FOCUS_BOOST[c.life.focus]?.includes(t.cat)) w *= 2.2;
  if (c.life.flags['cat_' + t.cat] === c.year - 1) w *= 0.45;
  return w;
}

export function pickEvent(c: Ctx, auto: boolean): EventTemplate | null {
  const pool = ALL_EVENTS.filter((t) => eligible(c, t, auto));
  return c.r.weighted(pool, (t) => weightOf(c, t)) ?? null;
}

export function triggerEvent(g: GameState, r: RNG, t: EventTemplate): PendingEvent {
  const c = makeCtx(g, r);
  t.setup?.(c);
  const choices = t.choices.map((ch) => {
    let disabled: string | null = null;
    if (ch.when) { try { if (!ch.when(c)) disabled = ch.why ?? 'Unavailable'; } catch { disabled = 'Unavailable'; } }
    return { label: ch.label, hint: ch.hint, disabled, chance: ch.stat ? checkChance(c, ch.stat) : null };
  });
  const pending: PendingEvent = {
    tplId: t.id, title: text(t.title, c), text: text(t.text, c), cat: t.cat, npcId: c.npc?.id ?? null, year: g.year, choices, extra: { ...c.x },
  };
  c.life.flags['cat_' + t.cat] = g.year;
  return pending;
}

function runOutcome(c: Ctx, o: Outcome): { text: string; deltas: string[] } {
  const deltas = applyFx(c, o.fx);
  const extra = o.run?.(c);
  if (extra) deltas.push(...extra);
  return { text: text(o.text, c), deltas };
}
function pickOutcome(c: Ctx, ch: Choice): { o: Outcome; success: boolean } {
  if (!ch.stat) return { o: ch.ok, success: true };
  const success = c.r.chance(checkChance(c, ch.stat));
  return { o: success ? ch.ok : ch.fail ?? { text: 'It did not go as hoped.', fx: { happiness: -2 } }, success };
}

export function fireAuto(g: GameState, r: RNG, t: EventTemplate) {
  const c = makeCtx(g, r);
  t.setup?.(c);
  const { o } = pickOutcome(c, t.choices[0]);
  const res = runOutcome(c, o);
  logLife(c.life, g.year, res.text, KIND[t.cat], 1);
  c.life.cooldowns[t.id] = g.year + (t.cooldown ?? 8);
  c.life.flags['cat_' + t.cat] = g.year;
}

export function resolveEvent(g: GameState, r: RNG, idx: number): ResultCard {
  const pending = g.pending;
  if (!pending) throw new Error('No pending event');
  const t = EVENT_BY_ID[pending.tplId];
  const ch = t?.choices[idx];
  if (!t || !ch) { g.pending = null; return { title: 'The moment passes', text: 'Nothing comes of it.', deltas: [], cat: 'Action' }; }
  if (pending.choices[idx]?.disabled) throw new Error('Choice unavailable');
  const c = makeCtx(g, r, pending.npcId, { ...(pending.extra ?? {}) });
  const { o, success } = pickOutcome(c, ch);
  const res = runOutcome(c, o);
  const prefix = ch.stat ? (success ? '' : 'It went poorly. ') : '';
  c.life.cooldowns[t.id] = g.year + (t.cooldown ?? 8);
  if (t.once) c.life.flags['seen_' + t.id] = g.year;
  c.life.flags.lastEventYear = g.year;
  logLife(c.life, g.year, `${pending.title}: ${prefix}${res.text}`, KIND[t.cat], t.hist ?? 2);
  if (t.hist && t.hist >= 2 && success) addHistory(g, g.year, `${pending.title} (${c.p.first} ${c.p.last}, ${c.k.name}).`, 'legend', t.hist, c.k.id);
  g.pending = null;
  return { title: pending.title, text: prefix + res.text, deltas: res.deltas, cat: t.cat };
}

/** Choose this year's events. Returns true if a decision now awaits the player. */
export function yearlyEvents(g: GameState, r: RNG): boolean {
  const c = makeCtx(g, r);
  const scale = Math.max(1, c.p.race === 'human' ? 1 : { highElf: 4, woodElf: 3.5, darkElf: 3.5, dwarf: 3, beastfolk: 0.85, dragonkin: 3.5, demon: 5, celestial: 5.5, halfling: 1.4, orc: 0.72, ancient: 2, human: 1 }[c.p.race]);
  const sq = Math.sqrt(scale);
  // ambient (non-stopping) events
  for (let i = 0; i < 2; i++) if (r.chance(0.55 / sq)) { const t = pickEvent(c, true); if (t) fireAuto(g, r, t); }
  // decisions
  const gap = c.year - (c.life.flags.lastEventYear ?? c.year - 99);
  const p = gap >= 3 * sq ? 1 : 0.62 / sq;
  // urgent events (very high weight) always get through
  const t = pickEvent(c, false);
  if (!t) return false;
  const w = weightOf(c, t);
  if (w < 100 && !r.chance(p)) return false;
  g.pending = triggerEvent(g, r, t);
  return true;
}
