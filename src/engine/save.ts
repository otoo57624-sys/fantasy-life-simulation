// SaveEngine: IndexedDB persistence with slots, export/import and validation.
import type { GameState } from './types';
import { migrateSave, validateSave } from './saveCore';
import { SAVE_VERSION } from './game';
import { fullName } from './util';

const DB = 'etheria-saves';
const STORE = 'saves';

export interface SaveMeta { id: string; name: string; updatedAt: number; year: number; character: string; race: string; generation: number; seed: number; version: number; auto: boolean }
interface SaveRecord { id: string; meta: SaveMeta; data: GameState }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB is not available in this browser.')); return; }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open save database.'));
  });
}
function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { resolve(req.result); db.close(); };
    t.onerror = () => { reject(t.error ?? new Error('Save transaction failed.')); db.close(); };
    t.onabort = () => { reject(t.error ?? new Error('Save transaction aborted.')); db.close(); };
  }));
}

export function metaOf(g: GameState, auto: boolean): SaveMeta {
  const p = g.people[g.playerId];
  return { id: g.slotId, name: g.name, updatedAt: Date.now(), year: g.year, character: p ? fullName(p) : '?', race: p?.race ?? 'human', generation: g.dynasty.generations, seed: g.seed, version: g.version, auto };
}
export async function writeSave(g: GameState, auto = false): Promise<void> {
  const data = JSON.parse(JSON.stringify(g)) as GameState;
  data.pending = g.pending;
  await tx('readwrite', (s) => s.put({ id: g.slotId, meta: metaOf(g, auto), data } satisfies SaveRecord));
}
export async function listSaves(): Promise<SaveMeta[]> {
  const all = await tx<SaveRecord[]>('readonly', (s) => s.getAll() as IDBRequest<SaveRecord[]>);
  return all.map((r) => r.meta).sort((a, b) => b.updatedAt - a.updatedAt);
}
export async function loadSave(id: string): Promise<GameState> {
  const rec = await tx<SaveRecord | undefined>('readonly', (s) => s.get(id) as IDBRequest<SaveRecord | undefined>);
  if (!rec) throw new Error('Save not found.');
  return prepare(rec.data);
}
export async function deleteSave(id: string): Promise<void> { await tx('readwrite', (s) => s.delete(id)); }
export async function renameSave(id: string, name: string): Promise<void> {
  const rec = await tx<SaveRecord | undefined>('readonly', (s) => s.get(id) as IDBRequest<SaveRecord | undefined>);
  if (!rec) throw new Error('Save not found.');
  rec.data.name = name; rec.meta.name = name; rec.meta.updatedAt = Date.now();
  await tx('readwrite', (s) => s.put(rec));
}
export function prepare(raw: unknown): GameState {
  const migrated = migrateSave(raw);
  const v = validateSave(migrated);
  if (!v.ok) throw new Error(v.error);
  return v.game;
}
export function exportSave(g: GameState): string {
  return JSON.stringify({ etheria: true, version: SAVE_VERSION, exported: Date.now(), game: g });
}
export function parseImport(text: string): GameState {
  let obj: unknown;
  try { obj = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  const o = obj as { etheria?: boolean; game?: unknown };
  const g = prepare(o && o.etheria && o.game ? o.game : obj);
  g.slotId = `slot-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`; // never overwrite an existing slot
  return g;
}
