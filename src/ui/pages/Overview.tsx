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
  const occupation = student ? `Student · ${life.edu.school}` : careerTitle(p);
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
              <div className="flex flex-wrap gap-1 my-1.5"><Chip kind="gold">Age {age}</Chip><Chip>{rd.name}</Chip><Chip kind="purple">{stage}</Chip></div>
              <div className="text-[0.95rem] leading-tight"><b>{occupation}</b></div>
              <div className="flex items-center gap-1.5 mt-1.5 text-sm muted"><FlagSvg k={k} size={26} /><span className="truncate">{settlement?.name}, {k.name}</span></div>
              {rulerOf && <div className="mt-1"><Chip kind="red"><Crown size={11} /> {p.title ?? 'Ruler'}</Chip></div>}
            </div>
          </div>
          <div className="divider" />
          <div className="flex flex-col gap-1.5">
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Heart size={14} /> Health</span><Bar value={Math.max(0, life.health)} color={life.health > 50 ? '#4a9a4a' : life.health > 25 ? '#d49a2a' : '#c03a3a'} small label="Health" /><span className="pixel text-right text-[0.7rem]">{Math.round(Math.max(0, life.health))}</span></div>
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Sparkles size={14} /> Happy</span><Bar value={life.happiness} color="#e8b84a" small label="Happiness" /><span className="pixel text-right text-[0.7rem]">{Math.round(life.happiness)}</span></div>
            {mm > 0 && <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Zap size={14} /> Mana</span><Bar value={life.mana} max={mm} color={p.school ? SCHOOL_DEFS[p.school].color : '#6a8ae8'} small label="Mana" /><span className="pixel text-right text-[0.65rem]">{Math.round(life.mana)}</span></div>}
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Shield size={14} /> Repute</span><Bar value={Math.max(0, life.reputation)} color="#7a55b8" small label="Reputation" /><span className="pixel text-right text-[0.7rem]">{Math.round(life.reputation)}</span></div>
            <div className="stat-row"><span className="font-semibold flex items-center gap-1"><Swords size={14} /> Fame</span><Bar value={life.fame} color="#d4663c" small label="Fame" /><span className="pixel text-right text-[0.7rem]">{Math.round(life.fame)}</span></div>
          </div>
          <div className="divider" />
          <div className="flex items-center justify-between"><span className="flex items-center gap-1 font-bold"><Coins size={16} /> {fmtMoney(life.copper)}</span><span className="muted text-sm">Last year: <b className={(life.flags.lastNet ?? 0) >= 0 ? 'text-green-800' : 'text-red-800'}>{(life.flags.lastNet ?? 0) >= 0 ? '+' : ''}{fmtMoney(life.flags.lastNet ?? 0)}</b></span></div>
        </Panel>
        <Panel title="Key Attributes">
          <div className="flex flex-col gap-1">{top.map((a) => <Stat key={a} label={a === 'magicPotential' ? 'Magic' : a} value={p.attrs[a]} />)}</div>
          <div className="flex flex-wrap gap-1 mt-2">{p.traits.map((t) => <Chip key={t}>{t}</Chip>)}</div>
          <button className="btn btn-sm btn-parch mt-3" onClick={() => setPage('character')}>All attributes →</button>
        </Panel>
      </div>
      <div className="flex flex-col gap-3 sm:gap-4 min-w-0">
        {g.pending ? (
          <Panel dark className="glow-pulse" title={`A Decision Awaits: ${g.pending.title}`} icon={<Sparkles size={18} />}>
            <p className="mb-3 text-lg">{g.pending.text.slice(0, 200)}{g.pending.text.length > 200 ? '…' : ''}</p>
            <button className="btn" onClick={() => setEventOpen(true)}>Decide</button>
          </Panel>
        ) : (
          <Panel dark title="The Passage of Time" icon={<ScrollText size={18} />}>
            <p className="mb-3 text-[0.95rem]">It is <b>{yearLabel(g.year)}</b>. Time stops automatically when a decision needs you, or when a life ends.</p>
            <TimeControls />
            <div className="mt-2 flex items-center gap-2 text-sm"><span className="pixel text-[0.6rem]">Actions this year</span>{[0, 1, 2].map((i) => <span key={i} className={`inline-block w-4 h-4 border-2 border-[#05070f] ${i < life.ap ? 'bg-[var(--gold)]' : 'bg-[var(--navy-700)]'}`} />)}<span className="muted">(refresh each year)</span></div>
          </Panel>
        )}
        <Panel title="Yearly Focus" icon={<Zap size={18} />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">{FOCUS.map((f) => <button key={f.id} className={`btn btn-sm ${life.focus === f.id ? '' : 'btn-parch'}`} title={f.desc} aria-pressed={life.focus === f.id} onClick={() => act((gg) => setFocus(gg, f.id), { silent: true })}>{f.label}</button>)}</div>
          <p className="muted text-sm mt-2">{FOCUS.find((f) => f.id === life.focus)?.desc}</p>
        </Panel>
        <Panel title="Current Circumstances" icon={<Home size={18} />}>
          <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[0.95rem]">
            <li><MapPin size={13} className="inline" /> Home: {settlement?.name} ({settlement?.kind})</li>
            <li><b>Housing:</b> {HOUSING.find((h) => h.id === life.housing)?.name} · {DIETS[life.lifestyle].name} fare</li>
            <li><b>Realm:</b> {k.name} — stability {Math.round(k.stability)}, {k.crisis ? `${k.crisis.kind}` : 'at peace'}{warring ? ' (at war)' : ''}</li>
            <li><b>Class:</b> {p.cls} · family reputation {Math.round(g.dynasty.rep)}</li>
            <li><b>Education:</b> {student ? `${life.edu.path} (yr ${life.edu.years})` : life.edu.completed.length ? life.edu.completed.join(', ') : 'none'}</li>
            <li><b>Family:</b> {p.spouseId !== null && g.people[p.spouseId]?.deathYear === null ? `married to ${g.people[p.spouseId].first}` : 'unmarried'}, {p.childIds.length} child{p.childIds.length === 1 ? '' : 'ren'}</li>
            {life.guild && <li><b>Guild:</b> {life.guild.name} (rank {life.guild.rank + 1})</li>}
            {life.property.length > 0 && <li><b>Property:</b> {life.property.length} holding(s)</li>}
          </ul>
        </Panel>
        <Panel title="Recent Chronicle" icon={<ScrollText size={18} />} right={<button className="btn btn-xs btn-parch" onClick={() => setPage('history')}>Full history</button>}>
          {recent.map((l, i) => <div key={i} className={`log-line ${(l.sig ?? 1) >= 4 ? 'big' : (l.sig ?? 1) >= 2 ? 'sig' : ''}`}><span className="pixel text-[0.6rem] muted mr-2">{l.year - p.birthYear}y</span>{l.text}</div>)}
        </Panel>
        <Panel title="Around the World" dark>
          {world.map((h) => <div key={h.id} className="log-line" style={{ borderLeftColor: 'var(--navy-600)' }}><span className="pixel text-[0.6rem] text-[#9aa6d6] mr-2">{h.year}</span>{h.text}</div>)}
        </Panel>
      </div>
    </div>
  );
}
