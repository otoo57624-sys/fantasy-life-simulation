import { RACE_DEFS } from '../data/races';
import { STAGES, type GameState, type Kingdom, type Life, type LifeStage, type LogEntry, type Person, type Settlement } from './types';

export const ageOf = (p: Person, year: number) => Math.max(0, (p.deathYear ?? year) - p.birthYear);
/** age expressed in "human-equivalent years" so long-lived races pass through stages proportionally */
export const ageEq = (p: Person, year: number) => ageOf(p, year) / RACE_DEFS[p.race].lifeScale;
export function stageOfEq(eq: number): LifeStage {
  if (eq < 4) return STAGES[0];
  if (eq < 12) return STAGES[1];
  if (eq < 18) return STAGES[2];
  if (eq < 30) return STAGES[3];
  if (eq < 45) return STAGES[4];
  if (eq < 60) return STAGES[5];
  return STAGES[6];
}
export const stageOf = (p: Person, year: number) => stageOfEq(ageEq(p, year));
export const fullName = (p: Person) => `${p.first} ${p.last}`;
export const me = (g: GameState): Person => g.people[g.playerId];
export const lifeOf = (g: GameState): Life => {
  const l = g.people[g.playerId].life;
  if (!l) throw new Error('Player has no life state');
  return l;
};
export const kingdomOf = (g: GameState, id: number): Kingdom => g.world.kingdoms[id];
export const settlementOf = (g: GameState, id: number): Settlement => g.world.settlements[id] ?? g.world.settlements[0];
export const aliveKingdoms = (g: GameState) => g.world.kingdoms.filter((k) => k.alive);

export function fmtMoney(copper: number): string {
  const neg = copper < 0;
  let c = Math.abs(Math.round(copper));
  const gold = Math.floor(c / 10000);
  c -= gold * 10000;
  const silver = Math.floor(c / 100);
  c -= silver * 100;
  const parts: string[] = [];
  if (gold) parts.push(`${gold.toLocaleString()}g`);
  if (silver || (gold && c)) parts.push(`${silver}s`);
  if (c || parts.length === 0) parts.push(`${c}c`);
  return (neg ? '-' : '') + parts.join(' ');
}
export const silver = (s: number) => s * 100;
export const gold = (g: number) => g * 10000;

export function logLife(life: Life, year: number, text: string, kind: LogEntry['kind'] = 'life', sig = 1) {
  life.log.push({ year, text, kind, sig });
  if (life.log.length > 600) life.log.splice(0, life.log.length - 600);
}

export const TERRAIN_NAMES = ['Ocean', 'Plains', 'Forest', 'Mountains', 'Desert', 'Tundra', 'Swamp'];
export const TERRAIN_COLORS = ['#1e3a5f', '#8aa65a', '#3e6b3a', '#7a7468', '#d4b46a', '#d9e4ea', '#55704a'];

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
export function yearLabel(y: number): string {
  return y < 0 ? `${Math.abs(y)} BD` : `YD ${y}`;
}
export function title(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}
export const pct = (v: number) => `${Math.round(v)}%`;
