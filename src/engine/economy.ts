// EconomyEngine: currencies, market prices, salaries, taxes, property and yearly budgets.
import { CAREERS } from '../data/careers';
import { DIETS, HOUSING, ITEM_BY_ID, PROPERTY_TYPES } from '../data/items';
import { CLASS_WEALTH, classRank } from './character';
import { clamp, type RNG } from './rng';
import type { GameState, ItemCat, Life, Person } from './types';
import { ageEq, kingdomOf, logLife } from './util';

export function marketPrice(g: GameState, itemId: string, kingdomId?: number): number {
  const d = ITEM_BY_ID[itemId];
  if (!d) return 0;
  const k = kingdomId !== undefined ? g.world.kingdoms[kingdomId] : undefined;
  const local = k ? 0.85 + k.wealth / 330 : 1;
  return Math.max(10, Math.round(d.value * g.world.market.index[d.cat] * local));
}
export const sellPrice = (g: GameState, itemId: string, kingdomId?: number) => Math.round(marketPrice(g, itemId, kingdomId) * 0.55);

export function updateMarket(g: GameState, r: RNG) {
  const m = g.world.market;
  const wars = g.world.wars.length;
  const crises = g.world.kingdoms.filter((k) => k.alive && (k.crisis?.kind === 'famine' || k.crisis?.kind === 'plague')).length;
  let sum = 0;
  for (const c of Object.keys(m.index) as ItemCat[]) {
    let v = m.index[c];
    v += (1 - v) * 0.14 + r.gauss(0, 0.025);
    if (c === 'weapon' || c === 'armor') v += wars * 0.004;
    if (c === 'potion' || c === 'material') v += crises * 0.006;
    m.index[c] = clamp(v, 0.7, 1.55, );
    sum += m.index[c];
  }
  m.inflation = Math.round((sum / Object.keys(m.index).length) * 1000) / 1000;
}

export function salaryOf(g: GameState, p: Person, life: Life): number {
  const c = CAREERS[p.careerId];
  if (c.id === 'none') return 0;
  const k = kingdomOf(g, p.kingdomId);
  const base = c.salary[Math.min(p.careerLevel, c.salary.length - 1)] * 100;
  const wealthF = 0.75 + (k ? k.wealth : 50) / 200;
  const repF = 1 + clamp(life.reputation, -50, 100) / 400;
  return Math.round(base * wealthF * repF);
}

export function livingCost(g: GameState, life: Life, p: Person): number {
  const eq = ageEq(p, g.year);
  if (eq < 14) return 0;
  const m = g.world.market.inflation;
  const diet = DIETS[life.lifestyle].cost * m;
  let housing = HOUSING.find((h) => h.id === life.housing)?.cost ?? 0;
  if (life.housing === 'owned' && life.property.length === 0) housing = 2400;
  if (life.housing === 'family' && eq >= 20) housing = 0;
  return Math.round((life.housing === 'family' ? diet * 0.3 : diet) + housing * m);
}
export function propertyIncome(life: Life, p: Person, commerce: number): number {
  let total = 0;
  life.property.forEach((pr, i) => {
    const t = PROPERTY_TYPES.find((x) => x.kind === pr.kind);
    if (!t) return;
    const skillF = pr.kind === 'shop' ? 0.7 + commerce / 120 : 1;
    const livingHere = life.housing === 'owned' && i === 0 && p.settlementId === pr.settlementId;
    if (!livingHere) total += pr.value * t.rent * skillF;
    total -= pr.value * 0.012;
  });
  return Math.round(total);
}

export function yearlyEconomy(g: GameState, r: RNG, p: Person, life: Life) {
  const eq = ageEq(p, g.year);
  const k = kingdomOf(g, p.kingdomId);
  const student = life.edu.path !== 'none' && eq >= 16;
  let income = Math.round(salaryOf(g, p, life) * (student ? 0.4 : 1) * r.float(0.94, 1.06));
  if (eq < 16 && eq >= 6) income += Math.round(CLASS_WEALTH[p.cls] * 0.003 * (life.focus === 'work' ? 2 : 1));
  const property = propertyIncome(life, p, life.skills.commerce);
  const tax = income > 3000 ? Math.round((income - 3000) * ((k?.tax ?? 10) / 100) * (life.flags.taxExempt ? 0.3 : 1)) : 0;
  let cost = livingCost(g, life, p);
  // lavish habits of the wealthy: nobles spend more
  if (classRank(p.cls) >= 6 && eq >= 18) cost += Math.round(CLASS_WEALTH[p.cls] * 0.01);
  const net = income + property - tax - cost;
  life.copper += net;
  life.flags.lastIncome = income + Math.max(0, property);
  life.flags.lastCost = cost + tax + Math.max(0, -property);
  life.flags.lastNet = net;
  if (life.copper < 0) {
    life.flags.debtYears = (life.flags.debtYears ?? 0) + 1;
    life.happiness = clamp(life.happiness - 6);
    life.health = clamp(life.health - 2);
    if (life.copper < -200000 && life.property.length) {
      const lost = life.property.pop();
      if (lost) { life.copper += lost.value * 0.7; logLife(life, g.year, `Creditors seized your ${lost.name}.`, 'money', 3); }
    }
    if (life.copper < -300000) life.copper = -300000; // debtors' relief: debt is capped
    if (life.flags.debtYears === 1) logLife(life, g.year, 'You fell into debt and lenders began to circle.', 'money', 2);
  } else life.flags.debtYears = 0;
  if (eq >= 16 && life.focus === 'rest') life.copper = Math.max(life.copper, life.copper);
}

export function buyProperty(g: GameState, life: Life, p: Person, kind: (typeof PROPERTY_TYPES)[number]['kind']): { ok: boolean; msg: string } {
  const t = PROPERTY_TYPES.find((x) => x.kind === kind);
  if (!t) return { ok: false, msg: 'Unknown property.' };
  const k = kingdomOf(g, p.kingdomId);
  const price = Math.round(t.price * (0.85 + (k?.wealth ?? 50) / 330) * g.world.market.inflation);
  if (life.copper < price) return { ok: false, msg: 'You cannot afford that.' };
  const s = g.world.settlements[p.settlementId];
  life.copper -= price;
  life.property.push({ id: `prop-${g.year}-${life.property.length}-${p.id}`, kind, name: `${t.name} in ${s?.name ?? 'town'}`, value: price, kingdomId: p.kingdomId, settlementId: p.settlementId });
  logLife(life, g.year, `You purchased a ${t.name.toLowerCase()} in ${s?.name ?? 'town'}.`, 'money', 2);
  return { ok: true, msg: `Purchased a ${t.name}.` };
}
export function propertyPrice(g: GameState, p: Person, kind: (typeof PROPERTY_TYPES)[number]['kind']) {
  const t = PROPERTY_TYPES.find((x) => x.kind === kind)!;
  return Math.round(t.price * (0.85 + (kingdomOf(g, p.kingdomId)?.wealth ?? 50) / 330) * g.world.market.inflation);
}
