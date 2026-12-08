import { useMemo, type ReactNode } from 'react';
import { Baby, Briefcase, Castle, Coins, Dices, Flame, Heart, Hourglass, Landmark, Map as MapIcon, Skull, Sparkles, Star, Swords, Users, BookOpen, Church, Crown, Scroll, Save, ArrowRight, Sunrise } from 'lucide-react';
import { RACE_DEFS } from '../data/races';
import { CAREERS } from '../data/careers';
import { RNG } from '../engine/rng';
import { eligibleSuccessors } from '../engine/summary';
import type { EventCat, LifeStage } from '../engine/types';
import { ageOf, fmtMoney, fullName, stageOf, yearLabel } from '../engine/util';
import { careerTitle } from '../engine/career';
import { t } from '../i18n';
import { Chip, NAV, Panel } from './kit';
import { Portrait } from './Portrait';
import { useStore } from './store';

// --------------------------------------------------------------- scene banner
const STAGE_SKY: Record<LifeStage, [string, string, string]> = {
  Infancy: ['#f6b87a', '#e48a8a', '#6a4a8a'], Childhood: ['#8ad0f0', '#b8e4f0', '#f0e8c0'], Adolescence: ['#4aa0e0', '#8ad0f0', '#d8f0f0'],
  'Young Adulthood': ['#3a7ad0', '#7ab8e8', '#e8e0c0'], Adulthood: ['#6a5ab0', '#d8808a', '#f0b878'], 'Middle Age': ['#3a3a8a', '#9a5a8a', '#e09060'], 'Old Age': ['#0b1030', '#1b2450', '#3a3a7a'],
};
export function SceneBanner({ seed, stage, height = 120 }: { seed: number; stage: LifeStage; height?: number }) {
  const [a, b, c] = STAGE_SKY[stage];
  const night = stage === 'Old Age' || stage === 'Middle Age';
  const parts = useMemo(() => {
    const r = new RNG(seed * 31 + 7);
    const ridge = (base: number, amp: number, step: number) => { let d = `M0 ${height}`; let y = base; for (let x = 0; x <= 1200; x += step) { y = Math.max(base - amp, Math.min(base + amp * 0.3, y + r.int(-1, 1) * 8)); d += ` L${x} ${y} L${x + step} ${y}`; } return d + ` L1200 ${height} Z`; };
    const stars = Array.from({ length: 34 }, () => ({ x: r.int(0, 1200), y: r.int(2, height * 0.55), d: r.float(0, 3), s: r.chance(0.2) ? 3 : 2 }));
    const castleX = r.int(780, 1060);
    return { far: ridge(height * 0.72, 40, 24), near: ridge(height * 0.86, 28, 32), stars, castleX };
  }, [seed, height]);
  return (
    <svg viewBox={`0 0 1200 ${height}`} preserveAspectRatio="xMidYMax slice" className="w-full block" style={{ height, imageRendering: 'pixelated' }} shapeRendering="crispEdges" aria-hidden>
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="0.6" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
      <rect width="1200" height={height} fill="url(#sky)" />
      {night && parts.stars.map((s, i) => <rect key={i} className="star" style={{ animationDelay: `${s.d}s` }} x={s.x} y={s.y} width={s.s} height={s.s} fill="#fff6d0" />)}
      <circle cx={night ? 150 : 980} cy={height * 0.3} r="20" fill={night ? '#f4f0d8' : '#fff2b0'} opacity={night ? 0.95 : 0.9} />
      {night && <circle cx="158" cy={height * 0.3 - 4} r="17" fill={a} opacity="0.55" />}
      <path d={parts.far} fill={night ? '#1a2250' : '#5a6aa0'} opacity="0.85" />
      <g fill={night ? '#12183a' : '#3f4a7a'}>
        <rect x={parts.castleX} y={height * 0.5} width="64" height={height * 0.4} /><rect x={parts.castleX - 12} y={height * 0.4} width="22" height={height * 0.5} /><rect x={parts.castleX + 54} y={height * 0.36} width="22" height={height * 0.54} />
        {[0, 8, 16].map((o) => <rect key={o} x={parts.castleX - 12 + o} y={height * 0.4 - 6} width="6" height="6" />)}
        {[0, 8, 16].map((o) => <rect key={o + 'b'} x={parts.castleX + 54 + o} y={height * 0.36 - 6} width="6" height="6" />)}
        {night && <><rect x={parts.castleX + 20} y={height * 0.62} width="6" height="9" fill="#f0cf78" /><rect x={parts.castleX + 62} y={height * 0.5} width="5" height="8" fill="#f0cf78" /></>}
      </g>
      <path d={parts.near} fill={night ? '#0a0e26' : '#2c3560'} />
    </svg>
  );
}

// --------------------------------------------------------------- time controls
export function TimeControls({ compact = false }: { compact?: boolean }) {
  const { game, advance } = useStore();
  if (!game) return null;
  const locked = !!game.pending || !!game.deathSummary;
  return (
    <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label={t('Advance time')}>
      {!compact && <span className="pixel mr-1" style={{ fontSize: '0.65rem' }}><Hourglass size={12} className="inline mr-1" />{t('Advance')}</span>}
      {[1, 2, 5, 10].map((n) => <button key={n} className={`btn ${compact ? 'btn-xs' : 'btn-sm'}`} disabled={locked} onClick={() => advance(n)} title={locked ? t('Resolve the pending decision first') : t(n > 1 ? 'Advance {n} years' : 'Advance {n} year', { n })}>+{n}{t('y')}</button>)}
    </div>
  );
}

// --------------------------------------------------------------- header
export function Header() {
  const { game, setPage, saveNow, closeGame } = useStore();
  if (!game) return null;
  const p = game.people[game.playerId];
  const age = ageOf(p, game.year);
  return (
    <header className="sticky top-0 z-40 bg-[var(--navy-900)] border-b-4 border-[var(--gold-dark)]">
      <div className="flex items-center gap-2 px-2 sm:px-4 py-1.5">
        <button className="logo text-[var(--gold-light)] text-base sm:text-xl hidden sm:block" onClick={() => setPage('overview')} aria-label={t('Etheria home')}>ETHERIA</button>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[var(--parch-100)] truncate leading-tight" style={{ fontFamily: 'var(--font-display)' }}>{fullName(p)}</div>
          <div className="pixel text-[var(--gold-light)] truncate" style={{ fontSize: '0.6rem' }}>{yearLabel(game.year)} · {t('Age {n}', { n: age })} · {t(stageOf(p, game.year))}</div>
        </div>
        <TimeControls compact />
        <button className="btn btn-ghost btn-xs" onClick={() => void saveNow()} title={t('Save game')} aria-label={t('Save game')}><Save size={14} /></button>
        <button className="btn btn-ghost btn-xs hidden sm:inline-flex" onClick={closeGame} title={t('Return to title')}>{t('Menu')}</button>
      </div>
    </header>
  );
}

export function Sidebar() {
  const { page, setPage, game } = useStore();
  const p = game ? game.people[game.playerId] : null;
  return (
    <aside className="hidden lg:flex flex-col w-56 shrink-0 bg-[var(--navy-900)] border-r-4 border-[#05070f] sticky top-[52px] self-start h-[calc(100vh-52px)] overflow-y-auto py-2">
      {NAV.map((n) => <button key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => setPage(n.id)} aria-current={page === n.id ? 'page' : undefined}>{n.icon}{t(n.label)}</button>)}
      {game && p && <div className="mt-auto p-3 pixel text-[#7f8bc0]" style={{ fontSize: '0.58rem' }}>{t('Gen {gen} · {dynasty} · seed {seed}', { gen: game.dynasty.generations, dynasty: game.dynasty.name, seed: game.seed })}</div>}
    </aside>
  );
}
export function BottomNav() {
  const { page, setPage } = useStore();
  return <nav className="bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40" aria-label={t('Main navigation')}>{NAV.map((n) => <button key={n.id} className={page === n.id ? 'active' : ''} onClick={() => setPage(n.id)}>{n.icon}<span>{t(n.label.split(' ').pop() ?? n.label)}</span></button>)}</nav>;
}

// --------------------------------------------------------------- toasts
export function Toasts() {
  const { toasts } = useStore();
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}</div>;
}

// --------------------------------------------------------------- events
const CAT: Record<EventCat | 'Action', { c1: string; c2: string; icon: ReactNode }> = {
  Birth: { c1: '#f2b8a0', c2: '#8a5a8a', icon: <Baby size={44} /> }, Childhood: { c1: '#9ad46a', c2: '#3f7a3c', icon: <Sunrise size={44} /> }, Education: { c1: '#7aa8e8', c2: '#27336b', icon: <BookOpen size={44} /> },
  Friendship: { c1: '#f0cf78', c2: '#9a6a1c', icon: <Users size={44} /> }, Family: { c1: '#e89a7a', c2: '#7a3a2a', icon: <Heart size={44} /> }, Romance: { c1: '#f08aa8', c2: '#8a2a4a', icon: <Heart size={44} /> },
  Career: { c1: '#c8a060', c2: '#5a3a1a', icon: <Briefcase size={44} /> }, Magic: { c1: '#b890f0', c2: '#3a2a6a', icon: <Sparkles size={44} /> }, Adventure: { c1: '#8ac8a0', c2: '#1f4a32', icon: <Swords size={44} /> },
  Politics: { c1: '#d8a8e8', c2: '#4a2a6a', icon: <Landmark size={44} /> }, Religion: { c1: '#f8e8a0', c2: '#8a6a1c', icon: <Church size={44} /> }, Economics: { c1: '#f0d060', c2: '#6a5a10', icon: <Coins size={44} /> },
  Conflict: { c1: '#e86a5a', c2: '#5a1a1a', icon: <Flame size={44} /> }, History: { c1: '#d8c8a0', c2: '#5a4a2a', icon: <Scroll size={44} /> }, Discovery: { c1: '#80e0e0', c2: '#1a4a5a', icon: <MapIcon size={44} /> },
  Dilemma: { c1: '#c8c8d8', c2: '#3a3a5a', icon: <Dices size={44} /> }, 'Old Age': { c1: '#c8b8a0', c2: '#4a3a2a', icon: <Hourglass size={44} /> }, Legacy: { c1: '#f0cf78', c2: '#6a4a10', icon: <Crown size={44} /> },
  Action: { c1: '#f0cf78', c2: '#6a4a10', icon: <Star size={44} /> },
};
function EventArt({ cat, seed }: { cat: EventCat | 'Action'; seed: number }) {
  const c = CAT[cat];
  return (
    <div className="event-art" style={{ background: `linear-gradient(180deg, ${c.c1}, ${c.c2})` }}>
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 112" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => <rect key={i} className="star" style={{ animationDelay: `${(i * 0.37) % 3}s` }} x={(i * 97 + seed * 13) % 400} y={(i * 41 + seed * 7) % 60} width="3" height="3" fill="#fff8d8" />)}
        <path d={`M0 112 L0 84 ${Array.from({ length: 11 }, (_, i) => `L${i * 40} ${70 + ((i * 17 + seed * 5) % 24)} L${i * 40 + 40} ${70 + ((i * 17 + seed * 5) % 24)}`).join(' ')} L400 112Z`} fill="rgba(0,0,0,0.35)" />
      </svg>
      <div className="relative floaty text-[#fff6d0] drop-shadow-[0_3px_0_rgba(0,0,0,0.5)]">{c.icon}</div>
    </div>
  );
}

export function EventModal() {
  const { game, choose, eventOpen, setEventOpen, dismissResult } = useStore();
  if (!game || game.deathSummary) return null;
  if (game.result) {
    const r = game.result;
    return (
      <div className="overlay" role="dialog" aria-modal="true" aria-label={r.title}>
        <div className="event-card panel pframe">
          <EventArt cat={r.cat} seed={game.year} />
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 mb-2"><Chip kind="gold">{t('Outcome')}</Chip><Chip>{t(r.cat)}</Chip></div>
            <h2 className="text-xl sm:text-2xl mb-2">{r.title}</h2>
            <p className="text-lg leading-relaxed mb-3">{r.text}</p>
            {r.deltas.length > 0 && <div className="flex flex-wrap gap-1.5 mb-4">{r.deltas.map((d, i) => <Chip key={i} kind={/^[+]/.test(d) || /Gained|Rare|learn|Discover|Title|New occ/i.test(d) ? 'green' : /^[-−]/.test(d) || /Fatal/.test(d) ? 'red' : ''}>{d}</Chip>)}</div>}
            <button className="btn w-full" autoFocus onClick={dismissResult}>{t('Continue')} <ArrowRight size={16} /></button>
          </div>
        </div>
      </div>
    );
  }
  if (!game.pending || !eventOpen) return null;
  const e = game.pending;
  const p = game.people[game.playerId];
  const npc = e.npcId !== null ? game.people[e.npcId] : null;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={e.title}>
      <div className="event-card panel pframe">
        <EventArt cat={e.cat} seed={e.tplId.length * 3 + game.year} />
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 mb-2"><Chip kind="gold">{t(e.cat)}</Chip><Chip>{yearLabel(game.year)}</Chip><Chip>{t('Age {n}', { n: ageOf(p, game.year) })}</Chip></div>
          <h2 className="text-xl sm:text-2xl mb-2">{e.title}</h2>
          {npc && <div className="flex items-center gap-2 mb-2"><Portrait person={npc} year={game.year} size={44} /><span className="muted">{fullName(npc)} — {RACE_DEFS[npc.race].name}, {CAREERS[npc.careerId].name}</span></div>}
          <p className="text-lg sm:text-xl leading-relaxed mb-4">{e.text}</p>
          <div className="flex flex-col gap-2.5">
            {e.choices.map((c, i) => (
              <button key={i} className="choice-btn" disabled={!!c.disabled} onClick={() => choose(i)}>
                <span>{c.label}{c.disabled && <small className="block muted font-normal">{c.disabled}</small>}</span>
                {c.chance !== null && c.chance !== undefined && !c.disabled && <Chip kind={c.chance > 0.65 ? 'green' : c.chance > 0.4 ? 'gold' : 'red'}>{t(c.chance > 0.85 ? 'Very likely' : c.chance > 0.65 ? 'Likely' : c.chance > 0.4 ? 'Uncertain' : c.chance > 0.2 ? 'Risky' : 'Long odds')}</Chip>}
              </button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm mt-4" onClick={() => setEventOpen(false)}>{t('Look around first')}</button>
        </div>
      </div>
    </div>
  );
}
export function PendingBanner() {
  const { game, eventOpen, setEventOpen } = useStore();
  if (!game?.pending || eventOpen) return null;
  return <div className="panel-dark glow-pulse p-3 mb-3 flex items-center gap-3 flex-wrap"><Hourglass className="text-[var(--gold-light)]" /><span className="flex-1">{t('A decision awaits:')} <b>{game.pending.title}</b>. {t('Time is paused until you choose.')}</span><button className="btn btn-sm" onClick={() => setEventOpen(true)}>{t('Open')}</button></div>;
}

// --------------------------------------------------------------- death / succession
export function DeathModal() {
  const { game, pickHeir, newBloodline, closeGame } = useStore();
  if (!game?.deathSummary) return null;
  const s = game.deathSummary;
  const succ = eligibleSuccessors(game);
  const p = game.people[s.personId];
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('A life ends')}>
      <div className="event-card panel pframe" style={{ width: 'min(860px, 100%)' }}>
        <div className="event-art" style={{ background: 'linear-gradient(180deg,#2a2a4a,#0b1024)', height: 130 }}>
          <div className="flex items-center gap-4 relative">{p && <Portrait person={p} year={game.year} size={96} />}<div className="text-[#e8e0f8]"><Skull size={30} className="mb-1" /><div className="pixel" style={{ fontSize: '0.7rem' }}>{t('A life has ended')}</div></div></div>
        </div>
        <div className="p-4 sm:p-6">
          <h2 className="text-2xl sm:text-3xl mb-1">{s.name}</h2>
          <p className="muted mb-2">{RACE_DEFS[s.race].name} · {yearLabel(s.birthYear)} – {yearLabel(s.deathYear)} · {t('aged {n}', { n: s.age })} · {t('died of {cause}', { cause: s.cause })}</p>
          <div className="panel-dark p-3 mb-3"><h3 className="text-xl text-[var(--gold-light)] mb-1 shimmer-text">{s.ending}</h3><p className="lore">{s.endingText}</p></div>
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <div><h4 className="panel-title">{t('Life')}</h4><ul className="text-[0.95rem] space-y-0.5"><li>{t('Peak:')} <b>{s.peakTitle}</b></li><li>{t('Last occupation:')} {s.careerTitle}</li><li>{t('Kingdom:')} {s.kingdom}</li><li>{t('Fame:')} {s.fame} · {t('Wealth:')} {fmtMoney(s.wealth)}</li>{s.spouse.length > 0 && <li>{t('Spouse:')} {s.spouse.join(', ')}</li>}</ul></div>
            <div><h4 className="panel-title">{t('Descendants')}</h4>{s.children.length ? <ul className="text-[0.95rem] space-y-0.5">{s.children.slice(0, 8).map((c) => <li key={c}>{c}</li>)}</ul> : <p className="muted">{t('No children.')}</p>}</div>
            {s.feats.length > 0 && <div><h4 className="panel-title">{t('Feats')}</h4><ul className="text-[0.95rem] space-y-0.5">{s.feats.slice(-8).map((c, i) => <li key={i}>⚔ {c}</li>)}</ul></div>}
            {s.contributions.length > 0 && <div><h4 className="panel-title">{t('Mark on History')}</h4><ul className="text-[0.9rem] space-y-0.5">{s.contributions.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
          </div>
          <h3 className="text-lg mb-2 flex items-center gap-2"><Castle size={18} /> {t('The story continues…')}</h3>
          {succ.length > 0 ? <div className="grid sm:grid-cols-2 gap-2.5 mb-3">{succ.slice(0, 8).map(({ person, label }) => (
            <button key={person.id} className="choice-btn" onClick={() => pickHeir(person.id)}>
              <span className="flex items-center gap-2"><Portrait person={person} year={game.year} size={48} /><span><b>{fullName(person)}</b><small className="block muted font-normal">{label} · {t('age {n}', { n: ageOf(person, game.year) })} · {RACE_DEFS[person.race].name}{person.school ? t(' · mage') : ''}{person.royalOf !== undefined && game.world.kingdoms[person.royalOf]?.rulerId === person.id ? t(' · RULER') : ''}</small></span></span>
              <ArrowRight size={16} />
            </button>))}</div> : <p className="muted mb-3">{t('No living kin remain to carry your name.')}</p>}
          <div className="flex flex-wrap gap-2"><button className="btn btn-parch" onClick={newBloodline}><Sparkles size={16} /> {t('Begin a new bloodline in this world')}</button><button className="btn btn-ghost" onClick={closeGame}>{t('Return to title')}</button></div>
          <p className="muted text-sm mt-2">{t('The world does not reset: kingdoms, wars and history continue exactly as they were. Heirs inherit wealth, property, heirlooms, and a share of your reputation.')}</p>
        </div>
      </div>
    </div>
  );
}

export function CharacterStrip() {
  const { game } = useStore();
  if (!game) return null;
  const p = game.people[game.playerId];
  return <Chip kind="gold">{careerTitle(p)}</Chip>;
}
export { Panel };


