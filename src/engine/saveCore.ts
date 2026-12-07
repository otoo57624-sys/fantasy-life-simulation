// SaveEngine core (pure, testable): validation and migration of save data.
import { SAVE_VERSION } from './game';
import type { GameState } from './types';

type Raw = Record<string, unknown>;

/** Upgrades older save formats to the current version. */
export function migrateSave(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const d = raw as Raw;
  let v = typeof d.version === 'number' ? d.version : 0;
  if (v < 1) { d.achievements ??= {}; d.endingsSeen ??= []; v = 1; }
  if (v < 2) {
    // v2: introduced notes queue, created timestamp and dynasty heirlooms
    d.notes ??= [];
    d.created ??= Date.now();
    d.result ??= null;
    d.deathSummary ??= null;
    d.achievements ??= {};
    d.endingsSeen ??= [];
    const dyn = (d.dynasty ?? {}) as Raw;
    dyn.heirlooms ??= [];
    dyn.generations ??= 1;
    dyn.rep ??= 0;
    dyn.name ??= '';
    dyn.origin ??= dyn.name;
    d.dynasty = dyn;
    v = 2;
  }
  d.version = v;
  return d;
}

export function validateSave(raw: unknown): { ok: true; game: GameState } | { ok: false; error: string } {
  try {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'Not a save file.' };
    const d = raw as Partial<GameState> & Raw;
    if (typeof d.version !== 'number') return { ok: false, error: 'Missing version.' };
    if (d.version > SAVE_VERSION) return { ok: false, error: `Save was made with a newer game version (${d.version}).` };
    if (d.version < SAVE_VERSION) return { ok: false, error: 'Save needs migration.' };
    for (const k of ['seed', 'rng', 'year', 'playerId', 'nextId'] as const) if (typeof d[k] !== 'number' || !Number.isFinite(d[k] as number)) return { ok: false, error: `Invalid field: ${k}` };
    if (!d.world || typeof d.world !== 'object') return { ok: false, error: 'Missing world.' };
    const w = d.world;
    if (!Array.isArray(w.kingdoms) || !Array.isArray(w.settlements) || !Array.isArray(w.terrain) || !Array.isArray(w.owner)) return { ok: false, error: 'World data is corrupt.' };
    if (w.terrain.length !== w.W * w.H || w.owner.length !== w.W * w.H) return { ok: false, error: 'Map dimensions are inconsistent.' };
    if (w.kingdoms.length === 0) return { ok: false, error: 'No kingdoms.' };
    if (!d.people || typeof d.people !== 'object') return { ok: false, error: 'Missing people.' };
    const p = d.people[d.playerId as number];
    if (!p || !p.life) return { ok: false, error: 'The player character is missing.' };
    if (!Array.isArray(d.history) || !Array.isArray(d.pastLives) || !Array.isArray(d.lineage)) return { ok: false, error: 'Chronicle data is corrupt.' };
    if (!w.kingdoms[p.kingdomId] || !w.settlements[p.settlementId]) return { ok: false, error: 'Player location is invalid.' };
    if (d.pending && !Array.isArray(d.pending.choices)) return { ok: false, error: 'Pending event is corrupt.' };
    return { ok: true, game: d as unknown as GameState };
  } catch (e) {
    return { ok: false, error: 'Validation failed: ' + (e as Error).message };
  }
}
