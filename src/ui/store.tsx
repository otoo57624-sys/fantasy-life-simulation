import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { audio, DEFAULT_AUDIO, type AudioSettings } from '../engine/audio';
import { newGame, spawnPlayer, type NewGameOpts } from '../engine/game';
import { resolveEvent } from '../engine/eventEngine';
import { RNG } from '../engine/rng';
import { checkAchievements } from '../engine/achievements';
import { deleteSave, exportSave, listSaves, loadSave, parseImport, renameSave, writeSave, type SaveMeta } from '../engine/save';
import { advanceYears, checkFatal } from '../engine/simulation';
import { continueAs, startNewBloodline } from '../engine/summary';
import type { ActionResult } from '../engine/actions';
import type { GameState } from '../engine/types';
import { me } from '../engine/util';
import { isLang, setLang, syncDom, t, type Lang } from '../i18n';

export type Page = 'overview' | 'character' | 'family' | 'relationships' | 'career' | 'magic' | 'inventory' | 'map' | 'adventure' | 'kingdoms' | 'history' | 'achievements' | 'codex' | 'settings';
export interface Settings { audio: AudioSettings; autosave: boolean; textScale: number; reduceMotion: boolean; lang: Lang }
export interface Toast { id: number; text: string; kind: 'good' | 'bad' | 'gold' | 'info' }
const DEFAULT_SETTINGS: Settings = { audio: DEFAULT_AUDIO, autosave: true, textScale: 1, reduceMotion: false, lang: 'en' };

interface Store {
  game: GameState | null; page: Page; setPage: (p: Page) => void; settings: Settings; setSettings: (s: Settings) => void;
  saves: SaveMeta[]; refreshSaves: () => Promise<void>; toasts: Toast[]; notify: (t: string, k?: Toast['kind']) => void; saveStatus: string; eventOpen: boolean; setEventOpen: (b: boolean) => void;
  startNew: (o?: NewGameOpts) => void; adopt: (g: GameState) => void; load: (id: string) => Promise<void>; importText: (t: string) => void; closeGame: () => void;
  advance: (n: number) => void; choose: (i: number) => void; act: (fn: (g: GameState, r: RNG) => ActionResult | void, o?: { silent?: boolean }) => ActionResult | void;
  dismissResult: () => void; pickHeir: (id: number) => void; newBloodline: () => void; saveNow: () => Promise<void>; saveCopy: () => Promise<void>; removeSave: (id: string) => Promise<void>; rename: (id: string, name: string) => Promise<void>; exportCurrent: () => string;
}
const Ctx = createContext<Store | null>(null);
export const useStore = (): Store => { const s = useContext(Ctx); if (!s) throw new Error('Store missing'); return s; };

function loadSettings(): Settings {
  try { const raw = localStorage.getItem('etheria-settings'); if (raw) { const j = JSON.parse(raw); return { ...DEFAULT_SETTINGS, ...j, lang: isLang(j.lang) ? j.lang : 'en', audio: { ...DEFAULT_AUDIO, ...(j.audio ?? {}) } }; } } catch { /* ignore */ }
  return DEFAULT_SETTINGS;
}

export function StoreProvider({ children, initialGame }: { children: ReactNode; initialGame?: GameState }) {
  const [game, setGameState] = useState<GameState | null>(initialGame ?? null);
  const ref = useRef<GameState | null>(initialGame ?? null);
  const [page, setPageState] = useState<Page>('overview');
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  setLang(settings.lang); // must run during render so every child below translates with the current language
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [saveStatus, setSaveStatus] = useState('');
  const [eventOpen, setEventOpen] = useState(true);
  const tid = useRef(1);

  const notify = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = tid.current++;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const commit = useCallback((g: GameState | null) => {
    if (g) { for (const n of g.notes) { notify(n, 'gold'); audio.sfx('success'); } g.notes = []; }
    ref.current = g; setGameState(g);
  }, [notify]);
  const refreshSaves = useCallback(async () => { try { setSaves(await listSaves()); } catch { setSaves([]); } }, []);

  useEffect(() => { void refreshSaves(); }, [refreshSaves]);
  useEffect(() => {
    localStorage.setItem('etheria-settings', JSON.stringify(settings));
    audio.configure(settings.audio);
    document.documentElement.style.setProperty('--text-scale', String(settings.textScale));
    document.body.classList.toggle('reduce-motion', settings.reduceMotion);
    syncDom(settings.lang);
  }, [settings]);

  // autosave (debounced)
  useEffect(() => {
    if (!game || !settings.autosave) return;
    const t = window.setTimeout(() => {
      writeSave(game, true).then(() => setSaveStatus(t('Autosaved {time}', { time: new Date().toLocaleTimeString() }))).catch((e: Error) => setSaveStatus(t('Autosave failed: {msg}', { msg: e.message })));
    }, 900);
    return () => window.clearTimeout(t);
  }, [game, settings.autosave]);

  const mutate = useCallback(<T,>(fn: (g: GameState, r: RNG) => T): T | undefined => {
    if (!ref.current) return undefined;
    const g = structuredClone(ref.current);
    const r = new RNG(g.rng);
    let out: T;
    try { out = fn(g, r); } catch (e) { console.error(e); notify(t('Something went wrong: {msg}', { msg: (e as Error).message }), 'bad'); return undefined; }
    g.rng = r.s;
    const wasAlive = !ref.current.deathSummary;
    if (!g.deathSummary && !g.pending) { const rr = new RNG(g.rng); checkFatal(g, rr); g.rng = rr.s; }
    checkAchievements(g);
    if (wasAlive && g.deathSummary) audio.sfx('death');
    commit(g);
    return out;
  }, [commit, notify]);

  const store = useMemo<Store>(() => ({
    game, page, setPage: (p) => { audio.sfx('page'); setPageState(p); window.scrollTo({ top: 0 }); }, settings, setSettings: setSettingsState, saves, refreshSaves, toasts, notify, saveStatus, eventOpen, setEventOpen,
    startNew: (o) => { audio.sfx('page'); const g = newGame(o); setPageState('overview'); setEventOpen(true); commit(g); void writeSave(g, true).then(refreshSaves).catch(() => undefined); },
    adopt: (g) => { audio.sfx('page'); setPageState('overview'); setEventOpen(true); commit(g); void writeSave(g, true).then(refreshSaves).catch(() => undefined); },
    load: async (id) => { try { const g = await loadSave(id); setPageState('overview'); setEventOpen(true); commit(g); notify(t('Loaded {name}', { name: g.name }), 'good'); } catch (e) { notify((e as Error).message, 'bad'); } },
    importText: (t) => { try { const g = parseImport(t); setPageState('overview'); commit(g); void writeSave(g, false).then(refreshSaves); notify(t('Save imported.'), 'good'); } catch (e) { notify((e as Error).message, 'bad'); } },
    closeGame: () => { commit(null); void refreshSaves(); },
    advance: (n) => {
      mutate((g) => {
        const res = advanceYears(g, n);
        if (res.stop === 'event') { audio.sfx('event'); setEventOpen(true); }
        return res;
      });
    },
    choose: (i) => {
      mutate((g, r) => {
        const card = resolveEvent(g, r, i);
        g.result = card;
        audio.sfx(card.cat === 'Magic' ? 'magic' : 'click');
      });
    },
    act: (fn, o) => {
      const res = mutate((g, r) => fn(g, r));
      if (res && !o?.silent) {
        notify(res.msg, res.ok ? 'good' : 'bad');
        audio.sfx(res.ok ? 'success' : 'fail');
      }
      return res ?? undefined;
    },
    dismissResult: () => { mutate((g) => { g.result = null; }); },
    pickHeir: (id) => { mutate((g, r) => { continueAs(g, r, id); }); setPageState('overview'); },
    newBloodline: () => { mutate((g, r) => { startNewBloodline(g, r, (gg, rr) => spawnPlayer(gg, rr)); }); setPageState('overview'); },
    saveNow: async () => { if (!ref.current) return; try { await writeSave(ref.current, false); setSaveStatus(t('Saved {time}', { time: new Date().toLocaleTimeString() })); notify(t('Game saved.'), 'good'); await refreshSaves(); } catch (e) { notify(t('Save failed: {msg}', { msg: (e as Error).message }), 'bad'); } },
    saveCopy: async () => { if (!ref.current) return; try { const g = structuredClone(ref.current); g.slotId = `slot-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`; g.name = `${g.name} (copy)`; await writeSave(g, false); notify(t('Saved to a new slot.'), 'good'); await refreshSaves(); } catch (e) { notify(t('Save failed: {msg}', { msg: (e as Error).message }), 'bad'); } },
    removeSave: async (id) => { try { await deleteSave(id); await refreshSaves(); notify(t('Save deleted.')); } catch (e) { notify((e as Error).message, 'bad'); } },
    rename: async (id, name) => { try { await renameSave(id, name); if (ref.current && ref.current.slotId === id) { const g = structuredClone(ref.current); g.name = name; commit(g); } await refreshSaves(); } catch (e) { notify((e as Error).message, 'bad'); } },
    exportCurrent: () => exportSave(ref.current as GameState),
  }), [game, page, settings, saves, toasts, saveStatus, eventOpen, refreshSaves, notify, commit, mutate]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useMe() {
  const { game } = useStore();
  if (!game) throw new Error('no game');
  const p = me(game);
  return { g: game, p, life: p.life! };
}


