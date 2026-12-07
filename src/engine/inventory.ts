// Inventory & equipment helpers.
import { ITEM_BY_ID } from '../data/items';
import { RARE_ABILITIES } from '../data/magic';
import { ATTRS, SKILLS, type AttrId, type Life, type Person, type SkillId } from './types';

export function addItem(life: Life, id: string, qty = 1) {
  const ex = life.inventory.find((s) => s.id === id);
  if (ex) ex.qty += qty;
  else life.inventory.push({ id, qty });
}
export function removeItem(life: Life, id: string, qty = 1): boolean {
  const ex = life.inventory.find((s) => s.id === id);
  if (!ex || ex.qty < qty) return false;
  ex.qty -= qty;
  if (ex.qty <= 0) life.inventory = life.inventory.filter((s) => s !== ex);
  return true;
}
export const countItem = (life: Life, id: string) => life.inventory.find((s) => s.id === id)?.qty ?? 0;

export function equipTotals(life: Life) {
  const attrs: Partial<Record<AttrId, number>> = {};
  const skills: Partial<Record<SkillId, number>> = {};
  let power = 0, defense = 0, mana = 0;
  for (const s of life.inventory) {
    if (!s.equipped) continue;
    const d = ITEM_BY_ID[s.id];
    if (!d) continue;
    power += d.power ?? 0; defense += d.defense ?? 0; mana += d.mana ?? 0;
    for (const a of ATTRS) if (d.attrs?.[a]) attrs[a] = (attrs[a] ?? 0) + (d.attrs[a] as number);
    for (const k of SKILLS) if (d.skills?.[k]) skills[k] = (skills[k] ?? 0) + (d.skills[k] as number);
  }
  return { attrs, skills, power, defense, mana };
}
export function effAttr(p: Person, life: Life, a: AttrId): number {
  return Math.min(100, p.attrs[a] + (equipTotals(life).attrs[a] ?? 0));
}
export function effSkill(life: Life, s: SkillId): number {
  return Math.min(100, life.skills[s] + (equipTotals(life).skills[s] ?? 0));
}
export function equip(life: Life, id: string) {
  const d = ITEM_BY_ID[id];
  if (!d?.slot) return;
  for (const s of life.inventory) if (ITEM_BY_ID[s.id]?.slot === d.slot) s.equipped = false;
  const st = life.inventory.find((s) => s.id === id);
  if (st) st.equipped = true;
}
export function rareBonus(life: Life) {
  let mana = 0, power = 0;
  for (const k of life.magic.rare) { const d = RARE_ABILITIES[k]; if (d) { mana += d.manaBonus; power += d.powerBonus; } }
  return { mana, power };
}
