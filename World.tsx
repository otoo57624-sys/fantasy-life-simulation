import { t as tr } from '../../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Map as MapIcon, Scroll, Swords, Dumbbell, BookOpen, Shield } from 'lucide-react';
import { CONTINENTS, MONSTERS } from '../../data/lore';
import { RACE_DEFS } from '../../data/races';
import { expedition, joinGuild, relocate, trainAction } from '../../actions-bridge';
import { combatPower, scholarPower, survivalPower, refreshBoard } from '../../engine/adventure';
import { equipTotals, countItem } from '../../engine/inventory';
import { RNG } from '../../engine/rng';
import type { Feature, GameState, Kingdom, Settlement } from '../../engine/types';
import { fmtMoney, fullName, TERRAIN_COLORS, TERRAIN_NAMES } from '../../engine/util';
import { Bar, Chip, Empty, FlagSvg, PageHeader, Panel, Tabs } from '../kit';
import { useMe, useStore } from '../store';

const CELL = 10;
type Sel = { t: 'settlement'; id: number } | { t: 'feature'; id: number } | { t: 'kingdom'; id: number } | null;
const HIDDEN_KINDS = ['ruin', 'underground', 'danger'];
const FEATURE_GLYPH: Record<string, string> = { ruin: '▣', forest: '♣', mountain: '▲', desert: '≈', island: '◉', underground: '⊗', danger: '☠' };

function hash(x: number, y: number) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function visibleFeature(f: Feature, discovered: number[]) { return !HIDDEN_KINDS.includes(f.kind) || discovered.includes(f.id); }

function drawMap(canvas: HTMLCanvasElement, g: GameState, mode: 'political' | 'terrain', sel: Sel, discovered: number[]) {
  const w = g.world;
  canvas.width = w.W * CELL; canvas.height = w.H * CELL;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const colors = w.kingdoms.map((k) => k.color);
  const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
    const i = y * w.W + x; const t = w.terrain[i];
    let base = hex(TERRAIN_COLORS[t]);
    const n = hash(x, y);
    if (t === 0) { const wv = (Math.sin(x * 0.7 + y * 0.4) + 1) * 6; base = [30 + wv, 58 + wv, 95 + wv * 1.2]; }
    else { const sh = (n - 0.5) * 24; base = base.map((v) => Math.max(0, Math.min(255, v + sh))); }
    const o = w.owner[i];
    if (mode === 'political' && o >= 0 && t !== 0) { const kc = hex(colors[o]); base = base.map((v, k) => v * 0.55 + kc[k] * 0.45); }
    ctx.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
    ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    if (t === 3) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x * CELL + 3, y * CELL + 2, 3, 3); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x * CELL + 5, y * CELL + 5, 3, 4); }
    if (t === 2 && n > 0.45) { ctx.fillStyle = 'rgba(10,50,20,0.45)'; ctx.fillRect(x * CELL + 2, y * CELL + 3, 5, 5); }
    if (t === 4 && n > 0.6) { ctx.fillStyle = 'rgba(120,80,20,0.25)'; ctx.fillRect(x * CELL + 1, y * CELL + 6, 7, 2); }
  }
  // borders
  if (mode === 'political') {
    ctx.fillStyle = 'rgba(20,10,5,0.85)';
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
      const o = w.owner[y * w.W + x];
      if (w.terrain[y * w.W + x] === 0) continue;
      if (x + 1 < w.W && w.terrain[y * w.W + x + 1] !== 0 && w.owner[y * w.W + x + 1] !== o) ctx.fillRect((x + 1) * CELL - 1, y * CELL, 2, CELL);
      if (y + 1 < w.H && w.terrain[(y + 1) * w.W + x] !== 0 && w.owner[(y + 1) * w.W + x] !== o) ctx.fillRect(x * CELL, (y + 1) * CELL - 1, CELL, 2);
    }
  }
  // coast
  ctx.fillStyle = 'rgba(210,235,255,0.35)';
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.terrain[y * w.W + x] === 0) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w.W && ny < w.H && w.terrain[ny * w.W + nx] !== 0) { ctx.fillRect(x * CELL + (dx > 0 ? CELL - 2 : 0), y * CELL + (dy > 0 ? CELL - 2 : 0), dx !== 0 ? 2 : CELL, dy !== 0 ? 2 : CELL); } }
  }
  // continent names
  ctx.textAlign = 'center'; ctx.font = 'bold 17px Cinzel, Georgia, serif';
  for (const c of w.continents) { ctx.fillStyle = 'rgba(255,248,214,0.38)'; ctx.fillText(c.name.toUpperCase(), c.cx * CELL, (c.cy - (c.id === 4 ? 6 : 0)) * CELL - (c.id === 4 ? 0 : 0)); }
  // features
  ctx.font = '13px monospace';
  for (const f of w.features) {
    if (!visibleFeature(f, discovered)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillText(FEATURE_GLYPH[f.kind], f.x * CELL + CELL / 2 + 1, f.y * CELL + CELL - 1);
    ctx.fillStyle = f.kind === 'danger' ? '#ff7a6a' : f.kind === 'ruin' ? '#f0e0a0' : f.kind === 'underground' ? '#d8a0ff' : '#ffffff';
    ctx.fillText(FEATURE_GLYPH[f.kind], f.x * CELL + CELL / 2, f.y * CELL + CELL - 2);
  }
  // settlements
  for (const s of w.settlements) {
    const sz = s.kind === 'capital' ? 8 : s.kind === 'city' ? 6 : s.kind === 'town' ? 4 : 2;
    const k = w.kingdoms[s.kingdomId];
    if (!k?.alive) continue;
    ctx.fillStyle = '#111'; ctx.fillRect(s.x * CELL + CELL / 2 - sz / 2 - 1, s.y * CELL + CELL / 2 - sz / 2 - 1, sz + 2, sz + 2);
    ctx.fillStyle = s.kind === 'capital' ? '#f0cf60' : s.kind === 'city' ? '#f4f0e0' : '#d8d0b8'; ctx.fillRect(s.x * CELL + CELL / 2 - sz / 2, s.y * CELL + CELL / 2 - sz / 2, sz, sz);
    if (s.kind === 'capital') { ctx.font = 'bold 10px monospace'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,5,0,0.9)'; ctx.strokeText(s.name, s.x * CELL + CELL / 2, s.y * CELL - 3); ctx.fillStyle = '#fff6d0'; ctx.fillText(s.name, s.x * CELL + CELL / 2, s.y * CELL - 3); }
  }
  // player
  const p = g.people[g.playerId]; const ps = w.settlements[p.settlementId];
  if (ps) { const cx = ps.x * CELL + CELL / 2, cy = ps.y * CELL + CELL / 2; ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 6, cy - 4); ctx.lineTo(cx, cy + 1); ctx.lineTo(cx - 6, cy - 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
  // selection ring
  if (sel) {
    let sx = -1, sy = -1;
    if (sel.t === 'settlement') { const s = w.settlements[sel.id]; sx = s.x; sy = s.y; } else if (sel.t === 'feature') { const f = w.features[sel.id]; sx = f.x; sy = f.y; } else { const k = w.kingdoms[sel.id]; sx = k.cx; sy = k.cy; }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(sx * CELL - 3, sy * CELL - 3, CELL + 6, CELL + 6); ctx.strokeStyle = '#d4a63c'; ctx.strokeRect(sx * CELL - 5, sy * CELL - 5, CELL + 10, CELL + 10);
  }
}

function KingdomBrief({ k, g }: { k: Kingdom; g: GameState }) {
  const ruler = k.rulerId !== null ? g.people[k.rulerId] : null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-1"><FlagSvg k={k} size={48} /><div><h4 className="text-lg leading-tight">{tr(k.name)}</h4><div className="muted text-sm">{tr(k.kind === 'citystate' ? 'City-state' : k.kind === 'empire' ? 'Empire' : 'Kingdom')} · {tr(k.government)}</div></div></div>
      <ul className="text-sm space-y-0.5">
        <li><b>{tr('Ruler:')}</b> {ruler ? `${ruler.title ?? ''} ${fullName(ruler)}` : '—'} ({k.dynasty})</li>
        <li><b>{tr('Population:')}</b> {k.pop.toLocaleString()} · <b>{tr('Capital:')}</b> {tr(g.world.settlements[k.capitalId]?.name)}</li>
        <li>{tr('Wealth')} {Math.round(k.wealth)} · Military {Math.round(k.military)} · Stability {Math.round(k.stability)}</li>
        <li><b>{tr('Main people:')}</b> {RACE_DEFS[k.mainRace].plural} · {k.culture}</li>
        {k.crisis && <li className="text-red-900"><b>{tr('Crisis:')}</b> {tr(k.crisis.kind)}</li>}
        {g.world.wars.filter((w) => w.a === k.id || w.b === k.id).map((w) => <li key={w.id} className="text-red-900">⚔ At war with {g.world.kingdoms[w.a === k.id ? w.b : w.a].name}</li>)}
      </ul>
    </div>
  );
}

export function MapPage() {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'political' | 'terrain'>('political');
  const [sel, setSel] = useState<Sel>({ t: 'kingdom', id: p.kingdomId });
  useEffect(() => { if (ref.current) drawMap(ref.current, g, mode, sel, life.discovered); }, [g.world, g.year, mode, sel, life.discovered, g, life.discovered.length]);
  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = ref.current; if (!c) return;
    const r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * g.world.W, y = ((e.clientY - r.top) / r.height) * g.world.H;
    let best: Sel = null, bd = 1.9;
    for (const s of g.world.settlements) { if (!g.world.kingdoms[s.kingdomId]?.alive) continue; const d = Math.hypot(s.x + 0.5 - x, s.y + 0.5 - y); if (d < bd) { bd = d; best = { t: 'settlement', id: s.id }; } }
    for (const f of g.world.features) { if (!visibleFeature(f, life.discovered)) continue; const d = Math.hypot(f.x + 0.5 - x, f.y + 0.5 - y); if (d < bd) { bd = d; best = { t: 'feature', id: f.id }; } }
    if (!best) { const o = g.world.owner[Math.floor(y) * g.world.W + Math.floor(x)]; if (o >= 0) best = { t: 'kingdom', id: o }; }
    if (best) setSel(best);
  };
  const detail = useMemo(() => {
    if (!sel) return null;
    if (sel.t === 'settlement') { const s: Settlement = g.world.settlements[sel.id]; return { s, k: g.world.kingdoms[s.kingdomId] }; }
    if (sel.t === 'kingdom') return { k: g.world.kingdoms[sel.id] };
    return { f: g.world.features[sel.id] };
  }, [sel, g.world]);
  return (
    <div>
      <PageHeader icon={<MapIcon />} title={tr('World Map of Etheria')} sub={`${g.world.continents.length} continents · ${g.world.kingdoms.filter((k) => k.alive).length} living realms · ${g.world.settlements.length} settlements · borders shift with war and revolt`} />
      <div className="grid xl:grid-cols-[1fr_320px] gap-3">
        <div>
          <Tabs tabs={[{ id: 'political', label: 'Political' }, { id: 'terrain', label: 'Terrain' }]} value={mode} onChange={setMode} dark />
          <div className="map-wrap"><canvas ref={ref} className="map-canvas" onClick={onClick} role="img" aria-label={tr('Interactive map of Etheria. Click a settlement, landmark or kingdom to inspect it.')} /></div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-[var(--parch-100)]">
            <span><span className="inline-block w-2.5 h-2.5 bg-[#f0cf60] border border-black" /> {tr('capital')}</span><span><span className="inline-block w-2.5 h-2.5 bg-[#f4f0e0] border border-black" /> {tr('city/town')}</span><span className="text-red-400">◆ you</span>
            {Object.entries(FEATURE_GLYPH).map(([k, v]) => <span key={k}>{v} {k}</span>)}
            {TERRAIN_NAMES.slice(1).map((t, i) => <span key={t}><span className="inline-block w-2.5 h-2.5 border border-black" style={{ background: TERRAIN_COLORS[i + 1] }} /> {t}</span>)}
          </div>
          <p className="text-xs muted mt-1 text-[#9aa6d6]">{tr('Hidden ruins, underground realms and dangerous territories appear only after you discover them through adventure.')}</p>
        </div>
        <Panel title={tr('Inspect')} icon={<Compass size={18} />}>
          {detail?.s && detail.k && (
            <div>
              <h4 className="text-lg">{tr(detail.s.name)}</h4><p className="muted text-sm mb-1">{tr(detail.s.kind)} of {tr(detail.k.name)} · pop. {detail.s.pop.toLocaleString()}</p>
              <KingdomBrief k={detail.k} g={g} />
              <div className="flex gap-2 mt-3 flex-wrap">{detail.k.id !== p.kingdomId && <button className="btn btn-sm" onClick={() => act((gg, r) => relocate(gg, r, detail.k!.id))}>Travel & settle here (60s)</button>}{detail.k.id === p.kingdomId && <Chip kind="gold">{tr('Your homeland')}</Chip>}</div>
            </div>
          )}
          {detail?.f && (
            <div>
              <h4 className="text-lg">{tr(detail.f.name)}</h4><div className="flex gap-1 my-1"><Chip>{tr(detail.f.kind)}</Chip><Chip kind={detail.f.danger >= 4 ? 'red' : 'gold'}>{tr('Danger')} {detail.f.danger}/5</Chip>{life.discovered.includes(detail.f.id) && <Chip kind="green">{tr('discovered')}</Chip>}</div>
              <p className="text-sm">{tr(detail.f.desc)}</p>
              {detail.f.civ && life.flags['civ_' + detail.f.civ] && <p className="text-sm mt-1 lore">{tr('You have studied this civilization.')}</p>}
              <p className="text-xs muted mt-1">{tr('Explored by adventurers')} {tr('{n} time(s).', { n: detail.f.explored })} {detail.f.kingdomId >= 0 ? tr('Lies within {name}.', { name: g.world.kingdoms[detail.f.kingdomId]?.name }) : tr('Unclaimed territory.')}</p>
              <p className="text-xs mt-2">{tr('Plan expeditions from the')} <b>{tr('Adventure')}</b> {tr('page.')}</p>
            </div>
          )}
          {detail?.k && !detail.s && !detail.f && <KingdomBrief k={detail.k} g={g} />}
          {!detail && <Empty>{tr('Click the map to inspect a place.')}</Empty>}
        </Panel>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ adventure
export function AdventurePage() {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const [tab, setTab] = useState<'board' | 'places' | 'train'>('board');
  const [approach, setApproach] = useState<'careful' | 'bold' | 'stealth'>('careful');
  const eq = equipTotals(life);
  const board = life.boardYear === g.year ? life.board : [];
  const run = (opts: { featureId?: number; questId?: string }) => {
    const res = act((gg, r) => { const rr = new RNG(r.s); refreshBoard(gg, rr, gg.people[gg.playerId], gg.people[gg.playerId].life!); return expedition(gg, r, { ...opts, approach }); }, { silent: true });
    if (res && 'card' in res && res.card) { const card = res.card; act((gg) => { gg.result = { ...card, cat: 'Adventure' }; }, { silent: true }); }
    else if (res && !res.ok) act(() => ({ ok: false, msg: res.msg }));
  };
  const known = g.world.features.filter((f) => life.discovered.includes(f.id) || !HIDDEN_KINDS.includes(f.kind));
  return (
    <div>
      <PageHeader icon={<Swords />} title={tr('Adventure')} sub={tr('Guild contracts, ruins, monsters and mysteries. Your power, preparation and approach decide the outcome.')} />
      <div className="grid lg:grid-cols-[320px_1fr] gap-3">
        <div className="flex flex-col gap-3">
          <Panel title={tr('Readiness')} icon={<Shield size={18} />}>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="stat-row"><span className="font-semibold">{tr('Combat')}</span><Bar value={combatPower(p, life)} max={120} color="#b03a3a" small /><span className="pixel text-right text-[0.7rem]">{combatPower(p, life)}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Survival')}</span><Bar value={survivalPower(p, life)} max={100} color="#3f7a3c" small /><span className="pixel text-right text-[0.7rem]">{survivalPower(p, life)}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Lore')}</span><Bar value={scholarPower(p, life)} max={100} color="#4a6ab8" small /><span className="pixel text-right text-[0.7rem]">{scholarPower(p, life)}</span></div>
            </div>
            <p className="text-sm mt-2">{tr('Gear: +')}{eq.power} power, +{eq.defense} defense · Healing potions: {countItem(life, 'healing-potion')} · Greater: {countItem(life, 'greater-healing')}</p>
            <p className="text-sm">{tr('Health')} {Math.round(life.health)}/100 · Actions {life.ap}/3 · Expeditions: {life.expeditions} · Monsters slain: {life.kills}</p>
            <div className="divider" />
            <b className="text-sm">{tr('Approach')}</b>
            <div className="flex gap-1.5 mt-1">{(['careful', 'bold', 'stealth'] as const).map((a) => <button key={a} className={`btn btn-xs ${approach === a ? '' : 'btn-parch'}`} onClick={() => setApproach(a)}>{a}</button>)}</div>
            <p className="text-xs muted mt-1">{tr(approach === 'careful' ? 'Lower injury; slightly lower power.' : approach === 'bold' ? 'More power, more variance and injury.' : 'Relies on stealth and agility; less injury.')}</p>
            <div className="divider" />
            {life.guild ? <p className="text-sm"><b>{tr(life.guild.name)}</b><br />{tr('Rank')} {life.guild.rank + 1} of 5 · quests done {life.flags.questsDone ?? 0}{tr('. Higher ranks unlock harder, richer contracts.')}</p> : <><p className="text-sm mb-1">Join the Adventurers' Guild to access harder contracts (1 gold).</p><button className="btn btn-sm" onClick={() => act((gg) => joinGuild(gg))}>{tr('Join the guild')}</button></>}
          </Panel>
          <Panel title={tr('Bestiary Notes')} icon={<BookOpen size={18} />}>
            {life.encountered.length ? life.encountered.map((id) => { const m = MONSTERS.find((x) => x.id === id); return m ? <div key={id} className="text-sm mb-1"><b>{tr(m.name)}</b> <span className="muted">({m.type}, power {m.power})</span></div> : null; }) : <Empty>{tr('No creatures catalogued yet.')}</Empty>}
          </Panel>
        </div>
        <div>
          <Tabs tabs={[{ id: 'board', label: 'Quest Board' }, { id: 'places', label: 'Places & Exploration' }, { id: 'train', label: 'Training' }]} value={tab} onChange={setTab} dark />
          {tab === 'board' && (
            <Panel title={tr('Contracts at {place}', { place: g.world.settlements[p.settlementId].name })} icon={<Scroll size={18} />}>
              {board.length === 0 && <Empty>{tr('The board is empty. Check back after the year turns.')}</Empty>}
              <div className="grid md:grid-cols-2 gap-2.5">{board.map((q) => (
                <div key={q.id} className="p-2.5 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
                  <div className="flex justify-between gap-2"><b>{q.title}</b><Chip kind={q.difficulty >= 4 ? 'red' : q.difficulty >= 3 ? 'gold' : 'green'}>{'★'.repeat(q.difficulty)}</Chip></div>
                  <p className="text-sm muted">{tr(q.desc)}</p>
                  <p className="text-sm mt-1">{tr('Reward')} {fmtMoney(q.reward)} · +{q.rep} reputation · from {q.giver}</p>
                  <button className="btn btn-xs mt-1.5" disabled={life.ap < 1 || life.expedition === g.year} onClick={() => run({ questId: q.id })}>{tr('Undertake')}</button>
                </div>))}</div>
              <p className="text-xs muted mt-2">{tr('One expedition per year. Without a guild, only simpler contracts are posted.')}</p>
            </Panel>
          )}
          {tab === 'places' && (
            <Panel title={tr('Known & Rumored Places')} icon={<Compass size={18} />} right={<button className="btn btn-xs" disabled={life.ap < 1 || life.expedition === g.year} onClick={() => run({})}>{tr('Explore uncharted land')}</button>}>
              <div className="grid md:grid-cols-2 gap-2.5">{known.map((f) => (
                <div key={f.id} className="p-2.5 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
                  <div className="flex justify-between gap-2"><b>{FEATURE_GLYPH[f.kind]} {tr(f.name)}</b><Chip kind={f.danger >= 4 ? 'red' : 'gold'}>{tr('Danger')} {f.danger}</Chip></div>
                  <p className="text-sm muted">{tr(f.desc)}</p><p className="text-xs">{tr(f.kind)} · {f.kingdomId >= 0 ? g.world.kingdoms[f.kingdomId]?.name : tr('Unclaimed')} · {tr('visited')} {f.explored}×</p>
                  <button className="btn btn-xs mt-1.5" disabled={life.ap < 1 || life.expedition === g.year} onClick={() => run({ featureId: f.id })}>{tr('Mount expedition')}</button>
                </div>))}</div>
              <p className="text-xs muted mt-2">{CONTINENTS.length} {tr('continents hold more secrets than any one life can map. Exploring may reveal hidden ruins, underground realms, and ancient civilizations.')}</p>
            </Panel>
          )}
          {tab === 'train' && (
            <Panel title={tr('Training Grounds')} icon={<Dumbbell size={18} />}>
              <p className="mb-2 text-sm">{tr('Each session costs 1 action and improves your readiness.')}</p>
              <div className="grid sm:grid-cols-3 gap-2">
                <button className="btn" disabled={life.ap < 1} onClick={() => act((gg, r) => trainAction(gg, r, 'body'))}>{tr('Condition the body')}</button>
                <button className="btn" disabled={life.ap < 1} onClick={() => act((gg, r) => trainAction(gg, r, 'combat'))}>{tr('Weapons drill')}</button>
                <button className="btn" disabled={life.ap < 1} onClick={() => act((gg, r) => trainAction(gg, r, 'mind'))}>{tr('Study & reflect')}</button>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
