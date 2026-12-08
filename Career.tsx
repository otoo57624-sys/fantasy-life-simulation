import { t as tr } from '../../i18n';
import { Briefcase, Check, Crown, X } from 'lucide-react';
import { CAREER_LIST, CAREERS, xpNeed } from '../../data/careers';
import { doApplyCareer, quitCareer, workExtra } from '../../engine/actions';
import { careerCheck, careerTitle, peakLevel } from '../../engine/career';
import { salaryOf } from '../../engine/economy';
import { fmtMoney, yearLabel } from '../../engine/util';
import { Bar, Chip, Empty, PageHeader, Panel } from '../kit';
import { useMe, useStore } from '../store';

export default function CareerPage() {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const cur = CAREERS[p.careerId];
  const ruler = cur.special === 'ruler';
  const next = xpNeed(p.careerLevel);
  const sal = salaryOf(g, p, life);
  return (
    <div>
      <PageHeader icon={<Briefcase />} title={tr('Career')} sub={tr('Levels, salaries, reputation and requirements — change paths whenever fate allows.')} />
      <div className="grid lg:grid-cols-[360px_1fr] gap-3">
        <div className="flex flex-col gap-3">
          <Panel title={tr('Current Occupation')} icon={ruler ? <Crown size={18} /> : <Briefcase size={18} />}>
            <h3 className="text-xl">{careerTitle(p)}</h3>
            <p className="muted">{tr(cur.name)} · {cur.cat}</p>
            <p className="mt-1 text-[0.95rem]">{tr(cur.desc)}</p>
            {p.careerId !== 'none' && (
              <>
                <div className="divider" />
                <div className="flex flex-wrap gap-1 mb-2">{cur.levels.map((l, i) => <Chip key={l} kind={i === p.careerLevel ? 'gold' : i < p.careerLevel ? 'green' : ''}>{i + 1}. {l}</Chip>)}</div>
                {p.careerLevel < cur.levels.length - 1 ? <><Bar value={life.careerXp} max={next} label={tr('Career progress')} /><p className="text-sm mt-1">{tr('Progress')} {Math.round(life.careerXp)}/{next} {tr('to')} <b>{cur.levels[p.careerLevel + 1]}</b></p></> : <p className="text-sm"><b>{tr('Pinnacle reached.')}</b></p>}
                <p className="mt-2">{tr('Annual pay:')} <b>{fmtMoney(sal)}</b> · {life.careerYears} {tr('years in this role')}</p>
                <p className="text-sm muted">{tr('Primary skill:')} {cur.primary} ({Math.round(life.skills[cur.primary])})</p>
                <div className="flex gap-2 mt-3 flex-wrap"><button className="btn btn-sm" disabled={life.ap < 1} onClick={() => act((gg, r) => workExtra(gg, r))}>{tr('Take extra work')}</button>{!ruler && <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('Quit your current occupation?')) act((gg) => quitCareer(gg)); }}>{tr('Quit')}</button>}</div>
              </>
            )}
            {p.careerId === 'none' && <p className="mt-2 muted">{tr('You are between occupations. Apply below.')}</p>}
          </Panel>
          <Panel title={tr('Career History')}>
            {life.careerLog.length ? <ul className="text-[0.95rem] space-y-1">{[...life.careerLog].reverse().map((c, i) => <li key={i}><b>{tr(CAREERS[c.career].name)}</b> {tr('— peak')} {CAREERS[c.career].levels[Math.min(4, c.peak)]} <span className="muted">({yearLabel(c.from)} – {c.to === null ? 'present' : yearLabel(c.to)})</span></li>)}</ul> : <Empty>{tr('No career history yet.')}</Empty>}
            {life.titles.length > 0 && <><div className="divider" /><b>{tr('Titles:')}</b> {life.titles.join(' · ')}</>}
          </Panel>
        </div>
        <Panel title={tr('Available Paths')} right={<span className="muted text-xs">{tr('Applying costs 1 action')}</span>}>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {CAREER_LIST.filter((c) => c.id !== 'none').map((c) => {
              const chk = careerCheck(g, p, life, c.id);
              const peak = peakLevel(life, c.id);
              return (
                <div key={c.id} className={`p-2.5 border-2 ${chk.ok ? 'border-green-800 bg-[#eef3d8]' : 'border-[var(--parch-300)] bg-[var(--parch-50)]'}`}>
                  <div className="flex justify-between gap-2"><b>{tr(c.name)}</b><Chip>{c.cat}</Chip></div>
                  <p className="text-sm muted">{tr(c.desc)}</p>
                  <p className="text-xs mt-1">{tr('Pay:')} {fmtMoney(c.salary[0] * 100)} → {fmtMoney(c.salary[c.salary.length - 1] * 100)}/yr · Req: {c.reqText}</p>
                  {peak >= 0 && <p className="text-xs">{tr('Past peak:')} {c.levels[Math.min(4, peak)]}</p>}
                  {!chk.ok && chk.missing.length > 0 && <ul className="text-xs text-red-900 mt-1">{chk.missing.slice(0, 3).map((m) => <li key={m}><X size={10} className="inline" /> {m}</li>)}</ul>}
                  {chk.ok && <p className="text-xs text-green-900 mt-1"><Check size={10} className="inline" /> {tr('You qualify')}</p>}
                  <button className="btn btn-xs mt-2" disabled={!chk.ok || life.ap < 1} onClick={() => act((gg, r) => doApplyCareer(gg, r, c.id))}>{tr('Apply')}</button>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}
