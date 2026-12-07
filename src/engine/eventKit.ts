// Helpers shared by event data modules.
import { meetSomeone } from './relationships';
import type { Ctx, EventTemplate, Fx, Outcome } from './effects';
import type { Person, RelKind, TraitId } from './types';
import { CAREERS } from '../data/careers';
import { isAlive } from './lifecycle';

export const ev = (e: EventTemplate): EventTemplate => e;
export const F = (text: string | ((c: Ctx) => string), fx?: Fx, run?: Outcome['run']): Outcome => ({ text, fx, run });
export const nm = (c: Ctx) => c.npc?.first ?? 'someone';
export const tw = (c: Ctx, m: Partial<Record<TraitId, number>>): number => {
  let w = 1;
  for (const t of c.p.traits) w *= m[t] ?? 1;
  return w;
};
export function meet(c: Ctx, kind: RelKind, opts?: Parameters<typeof meetSomeone>[3]) {
  c.npc = meetSomeone(c.g, c.r, kind, opts);
}
export function relNpc(c: Ctx, kinds: RelKind[]): Person | undefined {
  const cands = c.life.relations.filter((x) => kinds.includes(x.kind)).map((x) => c.g.people[x.npcId]).filter(isAlive);
  return cands.length ? c.r.pick(cands) : undefined;
}
export const careerIs = (c: Ctx, ...ids: string[]) => ids.includes(c.p.careerId);
export const careerName = (c: Ctx) => CAREERS[c.p.careerId].name.toLowerCase();
export const rich = (c: Ctx) => c.life.copper;
export const coin = (g: number, s = 0, cp = 0) => g * 10000 + s * 100 + cp;
export const isRuler = (c: Ctx) => c.k.rulerId === c.p.id;
export const married = (c: Ctx) => c.p.spouseId !== null && isAlive(c.g.people[c.p.spouseId]);
export const spouse = (c: Ctx) => (c.p.spouseId !== null ? c.g.people[c.p.spouseId] : undefined);
export const kids = (c: Ctx) => c.p.childIds.map((id) => c.g.people[id]).filter(isAlive);
