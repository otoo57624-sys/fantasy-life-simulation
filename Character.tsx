import { t as tr } from '../../i18n';
import { useState } from 'react';
import { GraduationCap, User } from 'lucide-react';
import { ATTR_INFO, EDUCATION, SKILL_INFO, TRAIT_INFO } from '../../data/careers';
import { RACE_DEFS } from '../../data/races';
import { RARE_ABILITIES, SCHOOL_DEFS } from '../../data/magic';
import { ATTRS, EDU_IDS, SKILLS, TRAITS } from '../../engine/types';
import { appearanceOf, talentsOf } from '../../engine/character';
import { doDropOut, doEnroll } from '../../engine/actions';
import { eduCheck } from '../../engine/career';
import { equipTotals } from '../../engine/inventory';
import { ageEq, ageOf, fmtMoney, stageOf } from '../../engine/util';
import { Bar, Chip, Empty, PageHeader, Panel, Stat, Tabs } from '../kit';
import { Portrait } from '../Portrait';
import { useMe, useStore } from '../store';

export default function CharacterPage() {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const [tab, setTab] = useState<'attrs' | 'traits' | 'heritage' | 'education'>('attrs');
  const rd = RACE_DEFS[p.race];
  const eq = equipTotals(life);
  const eqAge = ageEq(p, g.year);
  return (
    <div>
      <PageHeader icon={<User />} title={tr('Character')} sub={`${p.first} ${p.last} — ${tr(rd.name)}, ${stageOf(p, g.year)}${rd.lifeScale > 1.5 ? ` (age ${ageOf(p, g.year)} ≈ ${Math.round(eqAge)} in human years)` : ''}`} />
      <Tabs tabs={[{ id: 'attrs', label: 'Attributes & Skills' }, { id: 'traits', label: 'Personality' }, { id: 'heritage', label: 'Heritage' }, { id: 'education', label: 'Education' }]} value={tab} onChange={setTab} dark />
      {tab === 'attrs' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Panel title={tr('Attributes')}>
            <div className="flex flex-col gap-1.5">{ATTRS.map((a) => <div key={a}><Stat label={a === 'magicPotential' ? 'Magic Potential' : a} value={p.attrs[a]} hint={ATTR_INFO[a]} />{(eq.attrs[a] ?? 0) !== 0 && <div className="text-xs muted pl-[7.7rem]">+{eq.attrs[a]} {tr('from equipment')}</div>}{p.pot && p.pot[a] > p.attrs[a] && <div className="text-xs muted pl-[7.7rem]">{tr('growing toward')} {p.pot[a]}</div>}</div>)}</div>
            <p className="muted text-sm mt-2">{tr('Attributes shift with age, training, events and gear. Children grow toward their potential.')}</p>
          </Panel>
          <Panel title={tr('Skills')}>
            <div className="flex flex-col gap-1.5">{SKILLS.map((s) => <Stat key={s} label={s} value={life.skills[s]} color="#3f7a3c" hint={SKILL_INFO[s]} />)}</div>
            <div className="divider" />
            <div className="flex flex-col gap-1.5"><Stat label={tr('Health')} value={Math.max(0, life.health)} color="#4a9a4a" /><Stat label={tr('Happiness')} value={life.happiness} color="#e8b84a" /><Stat label={tr('Reputation')} value={Math.max(0, life.reputation)} color="#7a55b8" /><Stat label={tr('Fame')} value={life.fame} color="#d4663c" />{life.infamy > 0 && <Stat label={tr('Infamy')} value={life.infamy} color="#6a2a2a" />}</div>
          </Panel>
        </div>
      )}
      {tab === 'traits' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Panel title={tr('Your Personality')}>
            {p.traits.length ? p.traits.map((t) => <div key={t} className="mb-2"><Chip kind="gold">{t}</Chip><p className="text-[0.95rem] mt-1">{tr(TRAIT_INFO[t].desc)}</p></div>) : <Empty>{tr('No defined traits.')}</Empty>}
            <p className="muted text-sm">{tr('Traits shape events, dialogue options, relationships, careers, and stat checks. They also develop over time through experience.')}</p>
          </Panel>
          <Panel title={tr('Dormant Temperaments')}>
            <div className="flex flex-wrap gap-1.5">{TRAITS.filter((t) => !p.traits.includes(t)).map((t) => <span key={t} className="tooltip-dot chip" title={tr(TRAIT_INFO[t].desc)}>{t}</span>)}</div>
            <p className="muted text-sm mt-2">{tr('Hover to read each. You may grow into these as your life unfolds.')}</p>
            <div className="divider" />
            <h4 className="font-bold">{tr('Ambition')}</h4><p>{tr('Your heart is set on')} {p.ambition}.</p>
          </Panel>
        </div>
      )}
      {tab === 'heritage' && (
        <div className="grid md:grid-cols-[200px_1fr] gap-3">
          <Panel><Portrait person={p} year={g.year} size={168} bg={g.world.kingdoms[p.kingdomId].color} /><p className="text-sm mt-2">{appearanceOf(p)}</p></Panel>
          <Panel title={`${tr(rd.name)}${p.mixed ? ` · ${tr('{x} ancestry', { x: tr(RACE_DEFS[p.mixed].name) })}` : ''}`}>
            <p className="lore mb-2">{tr(rd.tagline)}</p><p className="mb-2">{tr(rd.lore)}</p>
            <p className="text-[0.95rem]"><b>{tr('Culture:')}</b> {rd.culture}</p><p className="text-[0.95rem]"><b>{tr('Society:')}</b> {rd.society}</p>
            <p className="text-[0.95rem]"><b>{tr('Lifespan:')}</b> ~{rd.lifespan} {tr('years')}</p>
            <div className="grid sm:grid-cols-3 gap-2 mt-2 text-[0.9rem]">
              <div><b className="text-green-900">{tr('Strengths')}</b><ul className="list-disc pl-4">{rd.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>
              <div><b className="text-red-900">{tr('Weaknesses')}</b><ul className="list-disc pl-4">{rd.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul></div>
              <div><b className="text-purple-900">{tr('Potential abilities')}</b><ul className="list-disc pl-4">{rd.abilities.map((s) => <li key={s}>{s}</li>)}</ul></div>
            </div>
            <div className="divider" />
            <p><b>{tr('Natural talents:')}</b> {talentsOf(p).join('; ')}</p>
            <p><b>{tr('Magical affinity:')}</b> {p.school ? `${tr(SCHOOL_DEFS[p.school].name)} — ${p.affinity}/100` : tr('None — you cannot cast spells.')}</p>
            {p.bloodline && <p><b>{tr('Bloodline:')}</b> <Chip kind="purple">{p.bloodline}</Chip></p>}
            {life.magic.rare.length > 0 && <div className="mt-1"><b>{tr('Rare abilities:')}</b> {life.magic.rare.map((k) => <div key={k} className="ml-3"><Chip kind="purple">{tr(RARE_ABILITIES[k]?.name)}</Chip> <span className="text-sm">{tr(RARE_ABILITIES[k]?.desc)}</span></div>)}</div>}
            <p className="mt-1"><b>{tr('Inherited:')}</b> {tr('traits and talents blend from')} {p.fatherId !== null && g.people[p.fatherId] ? g.people[p.fatherId].first : tr('your father')} {tr('and')} {p.motherId !== null && g.people[p.motherId] ? g.people[p.motherId].first : tr('your mother')}.</p>
          </Panel>
        </div>
      )}
      {tab === 'education' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Panel title={tr('Current Studies')} icon={<GraduationCap size={18} />}>
            {life.edu.path !== 'none' ? (
              <><h4 className="text-lg">{tr(EDUCATION[life.edu.path].name)}</h4><p className="muted mb-1">{life.edu.school}</p><Bar value={life.edu.years} max={EDUCATION[life.edu.path].years} label={tr('Progress')} /><p className="text-sm mt-1">{tr('Year {n} of {m}', { n: life.edu.years, m: EDUCATION[life.edu.path].years })} · {fmtMoney(Math.round(EDUCATION[life.edu.path].cost / EDUCATION[life.edu.path].years))}{tr('/year')}</p><p className="text-sm mt-1">{tr('Trains:')} {EDUCATION[life.edu.path].skills.join(', ')}; attributes: {EDUCATION[life.edu.path].attrs.join(', ')}.</p><button className="btn btn-danger btn-sm mt-3" onClick={() => { if (confirm('Leave your studies?')) act((gg) => doDropOut(gg)); }}>{tr('Leave school')}</button></>
            ) : <Empty>{tr('You are not currently enrolled.')}</Empty>}
            <div className="divider" />
            <h4 className="font-bold mb-1">{tr('Completed')}</h4>
            {life.edu.completed.length ? <div className="flex flex-wrap gap-1.5">{life.edu.completed.map((e, i) => <Chip key={i} kind="green">{tr(EDUCATION[e].name)}</Chip>)}</div> : <p className="muted">{tr('None yet.')}</p>}
          </Panel>
          <Panel title={tr('Paths of Learning')}>
            <div className="flex flex-col gap-2">{EDU_IDS.filter((e) => e !== 'none').map((e) => {
              const d = EDUCATION[e]; const chk = eduCheck(g, p, life, e);
              return (
                <div key={e} className="p-2 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
                  <div className="flex justify-between gap-2 items-start"><div><b>{tr(d.name)}</b><div className="text-sm muted">{tr(d.desc)}</div><div className="text-xs muted">{tr('Ages')} {d.minAge}–{d.maxAge} · {d.years} yrs · {d.cost ? fmtMoney(d.cost) : 'free'} · {d.req}</div></div>
                    <button className="btn btn-xs shrink-0" disabled={!chk.ok} title={chk.msg} onClick={() => act((gg) => doEnroll(gg, e))}>{tr('Enroll')}</button></div>
                  {!chk.ok && <div className="text-xs text-red-900 mt-0.5">{chk.msg}</div>}
                </div>);
            })}</div>
          </Panel>
        </div>
      )}
    </div>
  );
}
