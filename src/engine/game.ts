// Game bootstrap: creating a new world and character.
import { checkAchievements } from './achievements';
import { createBirthFamily } from './family';
import { simulateKingdoms } from './kingdom';
import { simulateNPCs } from './npc';
import { updateMarket } from './economy';
import { RNG } from './rng';
import { generateWorld, populateWorld } from './world';
import type { GameState, Gender, Person, RaceId, SocialClass } from './types';
import { fullName, logLife } from './util';
import { CLASSES } from './types';

export const SAVE_VERSION = 2;
export const START_YEAR = 1000;

export interface NewGameOpts { seed?: number; slotName?: string; race?: RaceId; cls?: SocialClass; gender?: Gender; first?: string; last?: string; kingdomId?: number }

export function newGame(opts: NewGameOpts = {}): GameState {
  const seed = (opts.seed ?? Math.floor(Math.random() * 4294967295)) >>> 0;
  const r = new RNG(seed);
  const g: GameState = {
    version: SAVE_VERSION, slotId: `slot-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, name: opts.slotName ?? 'New Life', seed, rng: 0, year: START_YEAR - 15, startYear: START_YEAR,
    world: generateWorld(r, seed), people: {}, nextId: 1, playerId: -1, lineage: [], pastLives: [], history: [], nextHist: 1, achievements: {}, endingsSeen: [], pending: null, result: null, deathSummary: null,
    dynasty: { name: '', rep: 0, generations: 1, heirlooms: [], origin: '' }, notes: [], created: Date.now(),
  };
  populateWorld(g, r);
  // let the world live for a while before the player is born, so history already exists
  for (let i = 0; i < 15; i++) { g.year++; updateMarket(g, r); simulateKingdoms(g, r); simulateNPCs(g, r); }
  const p = spawnPlayer(g, r, opts);
  g.playerId = p.id;
  g.lineage = [p.id];
  g.dynasty = { name: p.last, rep: p.cls === 'royal' ? 20 : p.cls === 'noble' ? 8 : 0, generations: 1, heirlooms: [], origin: p.last };
  if (!opts.slotName) g.name = `${fullName(p)}`;
  g.rng = r.s;
  checkAchievements(g);
  return g;
}

export function spawnPlayer(g: GameState, r: RNG, opts: NewGameOpts = {}): Person {
  const p = createBirthFamily(g, r, { race: opts.race, cls: opts.cls, gender: opts.gender, kingdomId: opts.kingdomId, name: opts.first ? { first: opts.first, last: opts.last ?? '' } : undefined });
  if (opts.first && !opts.last) p.last = g.people[p.fatherId ?? p.id]?.last ?? p.last;
  const father = p.fatherId !== null ? g.people[p.fatherId] : undefined;
  const mother = p.motherId !== null ? g.people[p.motherId] : undefined;
  const s = g.world.settlements[p.settlementId];
  logLife(p.life!, g.year, `You were born in ${s?.name ?? 'Etheria'}, ${g.world.kingdoms[p.kingdomId].name}, to ${father ? fullName(father) : 'an unknown father'} and ${mother ? fullName(mother) : 'an unknown mother'}, a ${p.cls} family.`, 'life', 4);
  return p;
}

export const CLASS_OPTIONS = CLASSES;
