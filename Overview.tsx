import { t as tr } from '../../i18n';
import { Coins, Crown, Heart, Home, MapPin, ScrollText, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { RACE_DEFS } from '../../data/races';
import { DIETS, HOUSING } from '../../data/items';
import { SCHOOL_DEFS } from '../../data/magic';
import { ATTRS, type Life } from '../../engine/types';
import { careerTitle } from '../../engine/career';
import { maxMana } from '../../engine/magic';
import { atWar } from '../../engine/lifecycle';
import { setFocus } from '../../engine/actions';
import { ageOf, fmtMoney, fullName, kingdomOf, stageOf, yearLabel } from '../../engine/util';
import { Bar, Chip, FlagSvg, Panel, Stat } from '../kit';
import { Portrait } from '../Portrait';
import { TimeControls } from '../shell';
import { useMe, useStore } from '../store';

const FOCUS: { id: Life['focus']; label: string; desc: string }[] = [
  { id: 'balanced', label: 'Balanced', desc: 'A little of everything.' },
  { id: 'study', label: 'Study', desc: 'Scholarship & intellect; education events.' },
  { id: 'train', label: 'Train', desc: 'Body & combat skill.' },
  { id: 'magic', label: 'Magic', desc: 'Mastery, control and spells; magical events.' },
  { id: 'work', label: 'Work', desc: 'Faster career progress and income events.' },
  { id: 'social', label: 'Socialize', desc: 'Bonds, charm, romance and family events.' },
  { id: 'adventure', label: 'Adventure', desc: 'Survival skills and adventure events (riskier).' },
  { id: 'rest', label: 'Rest', desc: 'Recover health and spirit; slower progress.' },
];

export default function Overview() {
  const { g, p, life } = useMe();
  const { act, setPage, setEventOpen } = useStore();
  const k = kingdomOf(g, p.kingdomId);
  const rd = RACE_DEFS[p.race];
  const age = ageOf(p, g.year);
  const stage = stageOf(p, g.year);
  const student = life.edu.path !== 'none';
  const occupation = student ? `${tr('Student')} · ${life.edu.school}` : careerTitle(p);
  const top = [...ATTRS].sort((a, b) => p.attrs[b] - p.attrs[a]).slice(0, 5);
  const mm = maxMana(p, life);
  const recent = [...life.log].reverse().filter((l) => l.sig === undefined || l.sig > 0 || true).slice(0, 14);
  const world = [...g.history].reverse().slice(0, 6);
  const settlement = g.world.settlements[p.settlementId];
  const rulerOf = k.rulerId === p.id;
  const warring = atWar(g, k.id);
  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-3 sm:gap-4">
      <div className="flex flex-col gap-3 sm:gap-4">
        <Panel>
          <div className="flex gap-3">
            <Portrait person={p} year={g.year} size={132} bg={k.color} className="floaty" />
            <div className="min-w-0 flex-1">
              <h2 className="text-xl leading-tight">{fullName(p)}</h2>
              <div className="flex flex-wrap gap-1 my-1.5"><Chip kind="gold">{tr('Age {n}', { n: age })}</Chip><Chip>{tr(rd.name)}</Chip><Chip kind="purple">{tr(stage)}</Chip></div>
              <div className="text-[0.95rem] leading-tight"><b>{occupation}</b></div>
              <div className="flex items-center gap-1.5 mt-1.5 text-sm muted"><FlagSvg k={k} size={26} /><span className="truncate">{tr(settlement?.name)}, {tr(k.name)}</span></div>
              {rulerOf && <div className="mt-1"><Chip kind="red"><Crown size={11} /> {p.title ?? tr('Ruler')}</Chip></div>}
            </div>
          </div>
          <div className="divider" />
          <div className="flex flex-col gap-1.5">
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Heart size={14} /> {tr('Health')}</span><Bar value={Math.max(0, life.health)} color={life.health > 50 ? '#4a9a4a' : life.health > 25 ? '#d49a2a' : '#c03a3a'} small label={tr('Health')} /><span className="pixel text-right text-[0.7rem]">{Math.round(Math.max(0, life.health))}</span></div>
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Sparkles size={14} /> {tr('Happy')}</span><Bar value={life.happiness} color="#e8b84a" small label={tr('Happiness')} /><span className="pixel text-right text-[0.7rem]">{Math.round(life.happiness)}</span></div>
            {mm > 0 && <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Zap size={14} /> {tr('Mana')}</span><Bar value={life.mana} max={mm} color={p.school ? SCHOOL_DEFS[p.school].color : '#6a8ae8'} small label={tr('Mana')} /><span className="pixel text-right text-[0.65rem]">{Math.round(life.mana)}</span></div>}
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Shield size={14} /> {tr('Repute')}</span><Bar value={Math.max(0, life.reputation)} color="#7a55b8" small label={tr('Reputation')} /><span className="pixel text-right text-[0.7rem]">{Math.round(life.reputation)}</span></div>
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Swords size={14} /> {tr('Fame')}</span><Bar value={life.fame} color="#d4663c" small label={tr('Fame')} /><span className="pixel text-right text-[0.7rem]">{Math.round(life.fame)}</span></div>
          </div>
          <div className="divider" />
          <div className="flex items-center justify-between"><span className="flex items-center gap-1 font-bold"><Coins size={16} /> {fmtMoney(life.copper)}</span><span className="muted text-sm">{tr('Last year:')} <b className={(life.flags.lastNet ?? 0) >= 0 ? 'text-green-800' : 'text-red-800'}>{(life.flags.lastNet ?? 0) >= 0 ? '+' : ''}{fmtMoney(life.flags.lastNet ?? 0)}</b></span></div>
        </Panel>
        <Panel title={tr('Key Attributes')}>
          <div className="flex flex-col gap-1">{top.map((a) => <Stat key={a} label={a === 'magicPotential' ? 'Magic' : a} value={p.attrs[a]} />)}</div>
          <div className="flex flex-wrap gap-1 mt-2">{p.traits.map((x) => <Chip key={x}>{tr(x)}</Chip>)}</div>
          <button className="btn btn-sm btn-parch mt-3" onClick={() => setPage('character')}>{tr('All attributes →')}</button>
        </Panel>
      </div>
      <div className="flex flex-col gap-3 sm:gap-4 min-w-0">
        {g.pending ? (
          <Panel dark className="glow-pulse" title={`${tr('A Decision Awaits:')} ${g.pending.title}`} icon={<Sparkles size={18} />}>
            <p className="mb-3 text-lg">{g.pending.text.slice(0, 200)}{g.pending.text.length > 200 ? '…' : ''}</p>
            <button className="btn" onClick={() => setEventOpen(true)}>{tr('Decide')}</button>
          </Panel>
        ) : (
          <Panel dark title={tr('The Passage of Time')} icon={<ScrollText size={18} />}>
            <p className="mb-3 text-[0.95rem]">{tr('It is')} <b>{yearLabel(g.year)}</b>{tr('. Time stops automatically when a decision needs you, or when a life ends.')}</p>
            <TimeControls />
            <div className="mt-2 flex items-center gap-2 text-sm"><span className="pixel text-[0.6rem]">{tr('Actions this year')}</span>{[0, 1, 2].map((i) => <span key={i} className={`inline-block w-4 h-4 border-2 border-[#05070f] ${i < life.ap ? 'bg-[var(--gold)]' : 'bg-[var(--navy-700)]'}`} />)}<span className="muted">(refresh each year)</span></div>
          </Panel>
        )}
        <Panel title={tr('Yearly Focus')} icon={<Zap size={18} />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">{FOCUS.map((f) => <button key={f.id} className={`btn btn-sm ${life.focus === f.id ? '' : 'btn-parch'}`} title={tr(f.desc)} aria-pressed={life.focus === f.id} onClick={() => act((gg) => setFocus(gg, f.id), { silent: true })}>{tr(f.label)}</button>)}</div>
          <p className="muted text-sm mt-2">{tr(FOCUS.find((f) => f.id === life.focus)?.desc ?? '')}</p>
        </Panel>
        <Panel title={tr('Current Circumstances')} icon={<Home size={18} />}>
          <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[0.95rem]">
            <li><MapPin size={13} className="inline" /> {tr('Home:')} {tr(settlement?.name)} ({tr(settlement?.kind ?? '')})</li>
            <li><b>{tr('Housing:')}</b> {tr(HOUSING.find((h) => h.id === life.housing)?.name ?? '')} · {tr(DIETS[life.lifestyle].name)} {tr('fare')}</li>
            <li><b>{tr('Realm:')}</b> {tr(k.name)} — {tr('stability')} {Math.round(k.stability)}, {k.crisis ? tr(`${tr(k.crisis.kind)}`) : tr('at peace')}{warring ? ` ${tr('(at war)')}` : ''}</li>
            <li><b>{tr('Class:')}</b> {tr(p.cls)} · {tr('family reputation')} {Math.round(g.dynasty.rep)}</li>
            <li><b>{tr('Education:')}</b> {student ? `${life.edu.path} (${tr('yr')} ${life.edu.years})` : life.edu.completed.length ? life.edu.completed.join(', ') : tr('none')}</li>
            <li><b>{tr('Family:')}</b> {p.spouseId !== null && g.people[p.spouseId]?.deathYear === null ? tr('married to {name}', { name: g.people[p.spouseId].first }) : tr('unmarried')}, {tr(p.childIds.length === 1 ? '{n} child' : '{n} children', { n: p.childIds.length })}</li>
            {life.guild && <li><b>{tr('Guild:')}</b> {tr(life.guild.name)} ({tr('rank')} {life.guild.rank + 1})</li>}
            {life.property.length > 0 && <li><b>{tr('Property:')}</b> {tr('{n} holding(s)', { n: life.property.length })}</li>}
          </ul>
        </Panel>
        <Panel title={tr('Recent Chronicle')} icon={<ScrollText size={18} />} right={<button className="btn btn-xs btn-parch" onClick={() => setPage('history')}>{tr('Full history')}</button>}>
          {recent.map((l, i) => <div key={i} className={`log-line ${(l.sig ?? 1) >= 4 ? 'big' : (l.sig ?? 1) >= 2 ? 'sig' : ''}`}><span className="pixel text-[0.6rem] muted mr-2">{l.year - p.birthYear}y</span>{l.text}</div>)}
        </Panel>
        <Panel title={tr('Around the World')} dark>
          {world.map((h) => <div key={h.id} className="log-line" style={{ borderLeftColor: 'var(--navy-600)' }}><span className="pixel text-[0.6rem] text-[#9aa6d6] mr-2">{h.year}</span>{h.text}</div>)}
        </Panel>
      </div>
    </div>
  );
}
