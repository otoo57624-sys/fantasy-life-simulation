import { t as tr } from '../../i18n';
import { useMemo, useState } from 'react';
import { Crown, Search } from 'lucide-react';
import { RELIGIONS } from '../../data/lore';
import { RACE_DEFS } from '../../data/races';
import { relocate } from '../../actions-bridge';
import { isAlive } from '../../engine/lifecycle';
import { ageOf, fullName, yearLabel } from '../../engine/util';
import { Bar, Chip, Empty, FlagSvg, PageHeader, Panel } from '../kit';
import { Portrait } from '../Portrait';
import { useMe, useStore } from '../store';

export default function KingdomsPage() {
  const { g, p } = useMe();
  const { act } = useStore();
  const [sel, setSel] = useState(p.kingdomId);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'pop' | 'wealth' | 'military' | 'stability' | 'name'>('pop');
  const [showDead, setShowDead] = useState(false);
  const list = useMemo(() => g.world.kingdoms.filter((k) => (showDead || k.alive) && k.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort]), [g.world.kingdoms, q, sort, showDead]);
  const k = g.world.kingdoms[sel] ?? g.world.kingdoms[0];
  const ruler = k.rulerId !== null ? g.people[k.rulerId] : undefined;
  const heir = k.heirId !== null ? g.people[k.heirId] : undefined;
  const religion = RELIGIONS.find((r) => r.id === k.religion);
  const wars = g.world.wars.filter((w) => w.a === k.id || w.b === k.id);
  const allies = g.world.alliances.filter(([a, b]) => a === k.id || b === k.id).map(([a, b]) => g.world.kingdoms[a === k.id ? b : a]);
  const ops = g.world.kingdoms.filter((o) => o.alive && o.id !== k.id).map((o) => ({ o, v: g.world.opinion[k.id]?.[o.id] ?? 0 })).sort((a, b) => b.v - a.v);
  const royals = k.royalIds.map((id) => g.people[id]).filter((x) => x && isAlive(x)).slice(0, 10);
  const events = g.history.filter((h) => h.kingdomId === k.id).slice(-8).reverse();
  return (
    <div>
      <PageHeader icon={<Crown />} title={tr('Kingdoms & Powers')} sub={tr('{a} realms stand; {b} wars rage; {c} alliances bind them.', { a: g.world.kingdoms.filter((x) => x.alive).length, b: g.world.wars.length, c: g.world.alliances.length })} />
      <div className="grid lg:grid-cols-[300px_1fr] gap-3">
        <Panel dark title={tr('Realms')}>
          <div className="flex gap-1.5 mb-2"><div className="relative flex-1"><Search size={14} className="absolute left-2 top-3 text-[#7f8bc0]" /><input type="text" className="!pl-7" placeholder={tr('Search…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr('Search kingdoms')} /></div></div>
          <div className="flex gap-1.5 mb-2"><select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={tr('Sort kingdoms')}><option value="pop">{tr('By population')}</option><option value="wealth">{tr('By wealth')}</option><option value="military">{tr('By military')}</option><option value="stability">{tr('By stability')}</option><option value="name">{tr('By name')}</option></select></div>
          <label className="text-xs flex items-center gap-1 mb-2"><input type="checkbox" checked={showDead} onChange={(e) => setShowDead(e.target.checked)} /> {tr('Include fallen realms')}</label>
          <div className="flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto pr-1">{list.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={`flex items-center gap-2 p-1.5 text-left border-2 ${x.id === sel ? 'border-[var(--gold)] bg-[var(--navy-700)]' : 'border-[#05070f] bg-[var(--navy-800)]'} ${x.alive ? '' : 'opacity-50'}`}>
              <FlagSvg k={x} size={36} /><span className="min-w-0 flex-1"><b className="block truncate text-sm">{tr(x.name)}{x.id === p.kingdomId && ' ★'}</b><span className="text-xs text-[#9aa6d6]">{x.alive ? `${x.government} · pop ${(x.pop / 1000).toFixed(0)}k` : 'fallen'}</span></span>
              {x.crisis && x.alive && <Chip kind="red">{tr(x.crisis.kind)}</Chip>}
            </button>))}</div>
        </Panel>
        <div className="flex flex-col gap-3">
          <Panel>
            <div className="flex gap-3 items-start flex-wrap">
              <FlagSvg k={k} size={96} />
              <div className="flex-1 min-w-[220px]"><h2 className="text-2xl">{tr(k.name)}</h2>
                <div className="flex flex-wrap gap-1 my-1"><Chip kind="gold">{tr(k.kind === 'citystate' ? 'City-state' : k.kind)}</Chip><Chip>{tr(k.government)}</Chip><Chip>{tr(k.culture)}</Chip>{!k.alive && <Chip kind="red">{tr('Fallen')}</Chip>}{k.crisis && <Chip kind="red">{tr(k.crisis.kind)}</Chip>}</div>
                <p className="text-sm">{k.story}</p></div>
            </div>
            {k.alive && k.id !== p.kingdomId && <button className="btn btn-sm mt-2" onClick={() => act((gg, r) => relocate(gg, r, k.id))}>Travel & settle here (60s)</button>}
          </Panel>
          <div className="grid md:grid-cols-2 gap-3">
            <Panel title={tr('Throne & Dynasty')}>
              {ruler ? <div className="flex gap-3"><Portrait person={ruler} year={g.year} size={78} bg={k.color} /><div className="text-sm"><b>{ruler.title} {fullName(ruler)}</b><br />{tr(RACE_DEFS[ruler.race].name)}, age {ageOf(ruler, g.year)}<br />{ruler.traits.join(', ')}<br />{tr('Dynasty:')} {k.dynasty}{heir && <><br />{tr('Heir:')} <b>{fullName(heir)}</b> ({ageOf(heir, g.year)})</>}</div></div> : <Empty>{tr('The throne is empty.')}</Empty>}
              {royals.length > 0 && <><div className="divider" /><b className="text-sm">{tr('Royal family')}</b><div className="flex flex-wrap gap-1 mt-1">{royals.map((r) => <Chip key={r.id}>{r.first} ({ageOf(r, g.year)})</Chip>)}</div></>}
              <div className="divider" /><b className="text-sm">{tr('Past rulers')}</b>
              <ul className="text-xs space-y-0.5 mt-1">{[...k.rulerLog].reverse().slice(0, 6).map((r, i) => <li key={i}><b>{r.title} {tr(r.name)}</b> ({r.from}–{r.to ?? 'now'}) <span className="muted">{r.note}</span></li>)}</ul>
            </Panel>
            <Panel title={tr('State of the Realm')}>
              <div className="flex flex-col gap-1.5 text-sm">
                {[['Population', k.pop / 40000, `${k.pop.toLocaleString()}`, '#6a8ae8'], ['Wealth', k.wealth, `${Math.round(k.wealth)}`, '#d4a63c'], ['Military', k.military, `${Math.round(k.military)}`, '#b03a3a'], ['Stability', k.stability, `${Math.round(k.stability)}`, '#3f7a3c'], ['Reputation', k.reputation, `${Math.round(k.reputation)}`, '#7a55b8'], ['Magic', k.magicLevel, `${Math.round(k.magicLevel)}`, '#9a77d8']].map(([l, v, t, c]) => (
                  <div key={l as string} className="stat-row" style={{ gridTemplateColumns: '6rem 1fr 4.5rem' }}><span className="font-semibold">{l}</span><Bar value={Math.min(100, v as number)} color={c as string} small /><span className="pixel text-right text-[0.65rem]">{t}</span></div>))}
              </div>
              <p className="text-sm mt-2"><b>{tr('Taxes:')}</b> {k.tax}% · <b>{tr('Capital:')}</b> {tr(g.world.settlements[k.capitalId]?.name)} · <b>{tr('People:')}</b> {RACE_DEFS[k.mainRace].plural}</p>
              <p className="text-sm"><b>{tr('Faith:')}</b> {tr(religion?.name)} <span className="muted">({religion?.god})</span></p>
            </Panel>
            <Panel title={tr('Laws & Factions')}>
              <ul className="text-sm list-disc pl-5">{k.laws.map((l) => <li key={l}>{l}</li>)}</ul>
              <div className="divider" />
              {k.factions.map((f) => <div key={tr(f.name)} className="mb-1"><div className="flex justify-between text-sm"><b>{tr(f.name)}</b><span className="muted">{f.stance}</span></div><Bar value={f.power} small color="#8a6a2a" /></div>)}
            </Panel>
            <Panel title={tr('Diplomacy')}>
              <p className="text-sm"><b>{tr('Wars:')}</b> {wars.length ? wars.map((w) => `${g.world.kingdoms[w.a === k.id ? w.b : w.a].name} (${tr('since')} ${w.start}; ${tr(w.cause)})`).join('; ') : tr('none')}</p>
              <p className="text-sm"><b>{tr('Allies:')}</b> {allies.length ? allies.map((a) => a.name).join(', ') : tr('none')}</p>
              <p className="text-sm"><b>{tr('Trade partners:')}</b> {k.tradePartners.length ? k.tradePartners.map((x) => g.world.kingdoms[x]?.name).join(', ') : tr('none')}</p>
              {k.alive && <><div className="divider" /><div className="grid grid-cols-2 gap-2 text-xs"><div><b className="text-green-900">{tr('Friendliest')}</b>{ops.slice(0, 3).map(({ o, v }) => <div key={o.id}>{tr(o.name)} ({Math.round(v)})</div>)}</div><div><b className="text-red-900">{tr('Frostiest')}</b>{ops.slice(-3).reverse().map(({ o, v }) => <div key={o.id}>{tr(o.name)} ({Math.round(v)})</div>)}</div></div></>}
            </Panel>
          </div>
          <Panel title={tr('Recent Events')}>{events.length ? events.map((h) => <div key={h.id} className="log-line"><span className="pixel text-[0.6rem] muted mr-2">{yearLabel(h.year)}</span>{h.text}</div>) : <Empty>{tr('Quiet times.')}</Empty>}</Panel>
        </div>
      </div>
    </div>
  );
}
