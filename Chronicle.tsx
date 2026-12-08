import { t as tr } from '../../i18n';
import { useState } from 'react';
import { Library, ScrollText, Trophy } from 'lucide-react';
import { ANCIENT_CIVS, GODS, MONSTERS, PROPHECIES, RELIGIONS } from '../../data/lore';
import { RACE_LIST } from '../../data/races';
import { SCHOOL_DEFS } from '../../data/magic';
import { ACHIEVEMENTS, ENDINGS } from '../../engine/achievements';
import { yearLabel } from '../../engine/util';
import { Chip, Empty, PageHeader, Panel, Tabs } from '../kit';
import { useMe } from '../store';

export function HistoryPage() {
  const { g, p, life } = useMe();
  const [tab, setTab] = useState<'world' | 'mine'>('world');
  const [kind, setKind] = useState('all');
  const [kid, setKid] = useState('all');
  const [mine, setMine] = useState(false);
  const [lk, setLk] = useState('all');
  const [limit, setLimit] = useState(60);
  const hist = [...g.history].reverse().filter((h) => (kind === 'all' || h.kind === kind) && (kid === 'all' || h.kingdomId === Number(kid)) && (!mine || h.player));
  const log = [...life.log].reverse().filter((l) => lk === 'all' || l.kind === lk);
  return (
    <div>
      <PageHeader icon={<ScrollText />} title={tr('History')} sub={tr('{n} recorded events across {y} years — kings, wars, discoveries and the marks of your own life.', { n: g.history.length, y: g.year + 5000 })} />
      <Tabs tabs={[{ id: 'world', label: 'World Timeline' }, { id: 'mine', label: 'Your Chronicle' }]} value={tab} onChange={setTab} dark />
      {tab === 'world' ? (
        <Panel>
          <div className="grid sm:grid-cols-3 gap-2 mb-3">
            <select value={kind} onChange={(e) => { setKind(e.target.value); setLimit(60); }} aria-label={tr('Filter by type')}><option value="all">{tr('All kinds')}</option>{['kingdom', 'war', 'peace', 'ruler', 'discovery', 'magic', 'disaster', 'player', 'culture', 'economy', 'legend', 'alliance'].map((k) => <option key={k} value={k}>{k}</option>)}</select>
            <select value={kid} onChange={(e) => { setKid(e.target.value); setLimit(60); }} aria-label={tr('Filter by kingdom')}><option value="all">{tr('All realms')}</option>{g.world.kingdoms.map((k) => <option key={k.id} value={k.id}>{tr(k.name)}</option>)}</select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> {tr('Only your influence')}</label>
          </div>
          {hist.slice(0, limit).map((h) => <div key={h.id} className={`log-line ${h.player ? 'big' : h.sig >= 3 ? 'sig' : ''}`}><span className="pixel text-[0.6rem] muted mr-2">{yearLabel(h.year)}</span><Chip>{tr(h.kind)}</Chip> {h.text}{h.player && ' ★'}</div>)}
          {hist.length === 0 && <Empty>{tr('No events match.')}</Empty>}
          {hist.length > limit && <button className="btn btn-sm mt-3" onClick={() => setLimit(limit + 100)}>Show more ({hist.length - limit} remaining)</button>}
        </Panel>
      ) : (
        <Panel>
          <select className="mb-3 sm:w-64" value={lk} onChange={(e) => setLk(e.target.value)} aria-label={tr('Filter your chronicle')}><option value="all">{tr('Everything')}</option>{['life', 'family', 'career', 'magic', 'adventure', 'world', 'money', 'health', 'social', 'edu', 'legacy'].map((k) => <option key={k} value={k}>{k}</option>)}</select>
          {log.slice(0, 150).map((l, i) => <div key={i} className={`log-line ${(l.sig ?? 1) >= 4 ? 'big' : (l.sig ?? 1) >= 2 ? 'sig' : ''}`}><span className="pixel text-[0.6rem] muted mr-2">{yearLabel(l.year)} · {l.year - p.birthYear}y</span>{l.text}</div>)}
          {log.length === 0 && <Empty>{tr('Nothing recorded.')}</Empty>}
        </Panel>
      )}
    </div>
  );
}

export function AchievementsPage() {
  const { g, life } = useMe();
  const earned = ACHIEVEMENTS.filter((a) => g.achievements[a.id] !== undefined).length;
  return (
    <div>
      <PageHeader icon={<Trophy />} title={tr('Achievements & Endings')} sub={tr('{a} of {b} achievements · {c} of {d} endings discovered', { a: earned, b: ACHIEVEMENTS.length, c: g.endingsSeen.length, d: ENDINGS.length })} />
      <Panel title={tr('Achievements')}>
        <div className="grid-auto">{ACHIEVEMENTS.map((a) => { const y = g.achievements[a.id]; return (
          <div key={a.id} className={`p-2.5 border-2 flex gap-2.5 ${y !== undefined ? 'border-[var(--gold-dark)] bg-[#fff2c0]' : 'border-[var(--parch-300)] bg-[var(--parch-50)] opacity-70'}`}>
            <div className="text-3xl w-10 text-center">{y !== undefined ? a.icon : '🔒'}</div><div><b>{tr(a.name)}</b><div className="text-sm muted">{tr(a.desc)}</div>{y !== undefined && <div className="pixel text-[0.55rem] mt-0.5 text-green-900">{tr('Earned')} {yearLabel(y)}</div>}</div>
          </div>); })}</div>
      </Panel>
      <div className="grid md:grid-cols-2 gap-3 mt-3">
        <Panel title={tr('Life Endings')} dark>
          <p className="text-sm muted mb-2">{tr('There is no single correct ending. Fifteen lives are possible; yours is shaped by what you do.')}</p>
          {ENDINGS.map((e) => { const seen = g.endingsSeen.includes(e.name); return <div key={e.id} className="mb-2"><b className={seen ? 'text-[var(--gold-light)]' : 'text-[#7f8bc0]'}>{seen ? e.name : '???'}</b>{seen && <div className="text-sm lore">{e.text}</div>}</div>; })}
        </Panel>
        <Panel title={tr('Lives Lived')}>
          {g.pastLives.length === 0 ? <Empty>{tr('No completed lives yet.')}</Empty> : g.pastLives.map((l, i) => <div key={i} className="mb-3"><b>{tr(l.name)}</b> <span className="muted">({l.birthYear}–{l.deathYear}, {l.race})</span><div className="text-sm"><Chip kind="gold">{l.ending}</Chip> {tr('· peak')} {l.peakTitle} · fame {l.fame}</div></div>)}
          <div className="divider" /><b className="text-sm">{tr('Current feats')}</b>
          <ul className="text-sm list-disc pl-5">{life.feats.length ? life.feats.slice(-12).map((f, i) => <li key={i}>{f}</li>) : <li className="muted">{tr('None yet.')}</li>}</ul>
        </Panel>
      </div>
    </div>
  );
}

export function CodexPage() {
  const { life } = useMe();
  const [tab, setTab] = useState<'bestiary' | 'races' | 'magic' | 'faith' | 'ancient'>('bestiary');
  return (
    <div>
      <PageHeader icon={<Library />} title={tr('Codex of Etheria')} sub={tr('Lore of the world: creatures, peoples, magic, gods, and the empires that came before.')} />
      <Tabs tabs={[{ id: 'bestiary', label: 'Bestiary' }, { id: 'races', label: 'Peoples' }, { id: 'magic', label: 'Magic' }, { id: 'faith', label: 'Gods & Faiths' }, { id: 'ancient', label: 'Ancients & Prophecies' }]} value={tab} onChange={setTab} dark />
      {tab === 'bestiary' && <div className="grid-auto">{MONSTERS.map((m) => { const seen = life.encountered.includes(m.id); return (
        <Panel key={m.id}><div className="flex justify-between gap-2"><h4 className="text-lg">{tr(m.name)}</h4><Chip kind={m.rarity === 'legendary' ? 'gold' : m.rarity === 'rare' ? 'purple' : ''}>{m.rarity}</Chip></div>
          <div className="flex gap-1 my-1"><Chip>{m.type}</Chip><Chip kind="red">{tr('Power')} {m.power}</Chip>{seen && <Chip kind="green">{tr('encountered')}</Chip>}</div>
          <p className="text-sm">{tr(m.lore)}</p><p className="text-sm mt-1"><b>{tr('Magic:')}</b> {m.magic}</p><p className="text-sm lore mt-1">{m.hist}</p></Panel>); })}</div>}
      {tab === 'races' && <div className="grid-auto">{RACE_LIST.map((r) => <Panel key={r.id}><h4 className="text-lg">{tr(r.name)}</h4><p className="lore text-sm">{tr(r.tagline)}</p><p className="text-sm mt-1">{tr(r.lore)}</p><p className="text-sm mt-1"><b>{tr('Culture:')}</b> {r.culture}</p><p className="text-sm"><b>{tr('Lifespan:')}</b> ~{r.lifespan} {tr('yrs ·')} <b>{tr('Magic:')}</b> {Math.round(r.magicRate * 62)}{tr('% awaken')}</p><p className="text-sm"><b>{tr('Strengths:')}</b> {r.strengths.join(', ')}</p><p className="text-sm"><b>{tr('Weaknesses:')}</b> {r.weaknesses.join(', ')}</p></Panel>)}</div>}
      {tab === 'magic' && <div className="grid-auto">{Object.values(SCHOOL_DEFS).map((s) => <Panel key={s.id}><h4 className="text-lg" style={{ color: s.color }}>{s.icon} {tr(s.name)}</h4><Chip kind={s.rarity === 'legendary' ? 'gold' : s.rarity === 'rare' ? 'purple' : ''}>{s.rarity}</Chip><p className="text-sm mt-1">{tr(s.desc)}</p>{s.opposite && <p className="text-xs muted">{tr('Opposes')} {tr(SCHOOL_DEFS[s.opposite].name)}</p>}</Panel>)}</div>}
      {tab === 'faith' && <div className="grid md:grid-cols-2 gap-3"><Panel title={tr('Faiths')}>{RELIGIONS.map((r) => <div key={r.id} className="mb-3"><b>{tr(r.name)}</b> <span className="muted">— {r.god}</span><p className="text-sm">{tr(r.desc)}</p><p className="text-xs lore">{tr('Tenets:')} {r.tenets.join(' · ')}</p></div>)}</Panel><Panel title={tr('The Gods')}>{GODS.map((gd) => <div key={tr(gd.name)} className="mb-3"><b>{tr(gd.name)}, {gd.title}</b> <Chip>{gd.domain}</Chip><p className="text-sm lore">{gd.legend}</p></div>)}</Panel></div>}
      {tab === 'ancient' && <div className="grid md:grid-cols-2 gap-3"><Panel title={tr('Ancient Civilizations')}>{ANCIENT_CIVS.map((c) => <div key={c.id} className="mb-3"><b>{tr(c.name)}</b> <span className="muted text-sm">({tr(c.era)})</span>{life.flags['civ_' + c.id] && <Chip kind="green">{tr('studied')}</Chip>}<p className="text-sm">{tr(c.desc)}</p><p className="text-xs muted">{tr('Relic:')} {c.relic}</p></div>)}</Panel><Panel title={tr('Prophecies')}>{PROPHECIES.map((pr) => <div key={pr.id} className="mb-3"><b>{tr(pr.name)}</b><p className="text-sm lore">"{pr.text}"</p></div>)}</Panel></div>}
    </div>
  );
}
