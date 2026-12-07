// HistoryEngine: permanent chronological record of world events.
import type { GameState, HistoryEntry } from './types';

export function addHistory(g: GameState, year: number, text: string, kind: HistoryEntry['kind'], sig = 1, kingdomId?: number, player = false) {
  g.history.push({ id: g.nextHist++, year, text, kind, sig, kingdomId, player });
  if (g.history.length > 4200) trimHistory(g);
}

/** Keeps the timeline bounded: drops the oldest low-significance entries first, never player entries. */
export function trimHistory(g: GameState) {
  const cutoff = g.year - 250;
  const keep: HistoryEntry[] = [];
  let dropped = 0;
  for (const h of g.history) {
    if (!h.player && h.sig <= 1 && h.year < cutoff && dropped < 800) dropped++;
    else keep.push(h);
  }
  g.history = keep;
  if (g.history.length > 4500) g.history = g.history.slice(g.history.length - 4000);
}

export function historyFor(g: GameState, opts: { kingdomId?: number; kind?: string; minSig?: number; player?: boolean }): HistoryEntry[] {
  return g.history.filter((h) => (opts.kingdomId === undefined || h.kingdomId === opts.kingdomId) && (!opts.kind || h.kind === opts.kind) && h.sig >= (opts.minSig ?? 0) && (!opts.player || h.player));
}
