import { t as tr } from '../../i18n';
import { Flame, Lock, Sparkles } from 'lucide-react';
import { INSTITUTIONS, RARE_ABILITIES, SCHOOL_DEFS, SPELLS, FORBIDDEN_TEXTS } from '../../data/magic';
import { ITEM_BY_ID } from '../../data/items';
import { doEnroll, doForbidden, doLearnSpell, doPractice, doStudySchool } from '../../actions-bridge';
import { equipTotals } from '../../engine/inventory';
import { maxMana, magicPower, schoolEfficiency, spellCost } from '../../engine/magic';
import { SCHOOLS } from '../../engine/types';
import { fmtMoney } from '../../engine/util';
import { Bar, Chip, Empty, PageHeader, Panel } from '../kit';
import { useMe, useStore } from '../store';

export default function MagicPage() {
  const { p, life } = useMe();
  const { act } = useStore();
  if (!p.school) {
    return (
      <div>
        <PageHeader icon={<Sparkles />} title={tr('Magic')} sub={tr('Not everyone is born with the gift.')} />
        <Panel title={tr('A Mundane Life')}><p className="text-lg mb-2">{tr('You were born without magical affinity. Spells do not answer you, and the academies will not admit you as a caster.')}</p><p className="mb-2">But mundane lives have their own power: steel, wits, and ancient relics. Some of the greatest heroes of Etheria never cast a spell. You can study magical theory (raising your scholarship and arcana), seek out artifacts, and shape history by other means.</p>
          <p className="lore">{tr('Equipped artifacts:')} {life.inventory.filter((i) => i.equipped && ITEM_BY_ID[i.id].cat === 'artifact').map((i) => ITEM_BY_ID[i.id].name).join(', ') || 'none'}</p></Panel>
      </div>
    );
  }
  const sd = SCHOOL_DEFS[p.school];
  const mm = maxMana(p, life);
  const awakened = life.magic.awakened;
  const eq = equipTotals(life);
  return (
    <div>
      <PageHeader icon={<Sparkles />} title={tr('Magic')} sub={`${sd.icon} ${tr(sd.name)} — ${tr(sd.desc)}`} />
      {!awakened && <Panel dark className="mb-3"><p>Your gift has not yet awakened. It usually stirs between the ages of ten and eighteen (adjusted for your race). Affinity: <b>{p.affinity}/100</b> {tr('in')} {tr(sd.name)}.</p></Panel>}
      <div className="grid lg:grid-cols-[320px_1fr] gap-3">
        <div className="flex flex-col gap-3">
          <Panel title={tr('Arcane Profile')}>
            <div className="flex items-center gap-3 mb-2"><span className="text-4xl floaty">{sd.icon}</span><div><b style={{ color: sd.color }} className="text-xl" >{tr(sd.name)}</b><div className="muted text-sm">{sd.rarity} {tr('school')}</div></div></div>
            <div className="flex flex-col gap-1.5">
              <div className="stat-row"><span className="font-semibold">{tr('Affinity')}</span><Bar value={p.affinity} color={sd.color} small /><span className="pixel text-right text-[0.7rem]">{p.affinity}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Mana')}</span><Bar value={life.mana} max={Math.max(1, mm)} color="#6a8ae8" small /><span className="pixel text-right text-[0.6rem]">{Math.round(life.mana)}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Control')}</span><Bar value={life.magic.control} color="#3f7a3c" small /><span className="pixel text-right text-[0.7rem]">{Math.round(life.magic.control)}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Power')}</span><Bar value={magicPower(p, life)} max={130} color="#d4663c" small /><span className="pixel text-right text-[0.7rem]">{magicPower(p, life)}</span></div>
              <div className="stat-row"><span className="font-semibold">{tr('Forbidden')}</span><Bar value={life.magic.forbidden} color="#5a2a7a" small /><span className="pixel text-right text-[0.7rem]">{Math.round(life.magic.forbidden)}</span></div>
              {life.magic.corruption > 0 && <div className="stat-row"><span className="font-semibold">{tr('Corruption')}</span><Bar value={life.magic.corruption} color="#7a1a3a" small /><span className="pixel text-right text-[0.7rem]">{Math.round(life.magic.corruption)}</span></div>}
            </div>
            <p className="text-sm muted mt-2">{tr('Max mana')} {mm}{eq.mana ? ` (+${eq.mana} ${tr('from artifacts')})` : ''}. {tr('Mana refills each year.')} {p.bloodline && <>{tr('Bloodline:')} <b>{p.bloodline}</b>.</>}</p>
            {life.magic.institution && <p className="text-sm mt-1"><b>{tr('Institution:')}</b> {life.magic.institution}</p>}
          </Panel>
          <Panel title={tr('Rare Abilities')}>
            {life.magic.rare.length ? life.magic.rare.map((k) => <div key={k} className="mb-1.5"><Chip kind="purple">{tr(RARE_ABILITIES[k]?.name)}</Chip><div className="text-sm">{tr(RARE_ABILITIES[k]?.desc)}</div></div>) : <Empty>{tr('You have no rare abilities. They are genuinely rare: perhaps 1 in 50 mages.')}</Empty>}
          </Panel>
          <Panel title={tr('Magical Institutions')}>
            {INSTITUTIONS.map((i) => <div key={i.id} className="mb-2 text-sm"><b>{tr(i.name)}</b>{life.magic.institution === i.name && <Chip kind="green">{tr('member')}</Chip>}<div className="muted">{tr(i.desc)}</div><div className="text-xs">{tr('Teaches:')} {i.schools.map((s) => SCHOOL_DEFS[s].name).join(', ')}</div></div>)}
            <button className="btn btn-sm" disabled={!awakened || life.edu.path !== 'none' || life.edu.completed.includes('magic')} onClick={() => act((gg) => doEnroll(gg, 'magic'))}>{tr('Enroll in a Magic Academy')}</button>
          </Panel>
        </div>
        <div className="flex flex-col gap-3">
          <Panel title={tr('Schools of Magic')} right={<span className="muted text-xs">{tr('Study costs 1 action')}</span>}>
            <div className="grid sm:grid-cols-2 gap-2">{SCHOOLS.map((s) => {
              const d = SCHOOL_DEFS[s]; const eff = schoolEfficiency(p, s);
              return (
                <div key={s} className="p-2 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
                  <div className="flex justify-between"><b style={{ color: d.color }}>{d.icon} {tr(d.name)}</b><span className="text-xs muted">{s === p.school ? 'primary' : eff >= 0.5 ? 'aptitude' : eff >= 0.3 ? 'secondary' : 'opposed'}</span></div>
                  <Bar value={life.magic.mastery[s]} color={d.color} small />
                  <div className="flex justify-between items-center mt-1"><span className="text-xs">{tr('Mastery')} {life.magic.mastery[s].toFixed(0)}</span><button className="btn btn-xs" disabled={!awakened || life.ap < 1} onClick={() => act((gg, r) => doStudySchool(gg, r, s))}>{tr('Study')}</button></div>
                </div>);
            })}</div>
          </Panel>
          <Panel title={tr('Spellbook')}>
            {SCHOOLS.filter((s) => life.magic.mastery[s] > 0 || s === p.school).map((s) => (
              <div key={s} className="mb-3">
                <h4 className="font-bold mb-1" style={{ color: SCHOOL_DEFS[s].color }}>{SCHOOL_DEFS[s].icon} {tr(SCHOOL_DEFS[s].name)}</h4>
                <div className="grid sm:grid-cols-2 gap-2">{SPELLS.filter((sp) => sp.school === s).map((sp) => {
                  const known = sp.id in life.magic.spells;
                  const locked = life.magic.mastery[s] < sp.need;
                  return (
                    <div key={sp.id} className={`p-2 border-2 ${known ? 'border-green-800 bg-[#eef3d8]' : 'border-[var(--parch-300)] bg-[var(--parch-50)]'} ${locked && !known ? 'opacity-70' : ''}`}>
                      <div className="flex justify-between gap-1"><b>{tr(sp.name)}</b><span className="chip">T{sp.tier} · {sp.mana}{tr('mp')}</span></div>
                      <div className="text-xs muted">{tr(sp.desc)} <i>({tr(sp.kind)})</i></div>
                      {known ? (<><Bar value={life.magic.spells[sp.id]} small color="#3f7a3c" /><div className="flex justify-between items-center mt-1"><span className="text-xs">{tr('Mastery')} {life.magic.spells[sp.id].toFixed(0)}</span><button className="btn btn-xs" disabled={life.ap < 1 || life.mana < sp.mana} onClick={() => act((gg, r) => doPractice(gg, r, sp.id))}>{tr('Practice')}</button></div></>)
                        : (<div className="flex justify-between items-center mt-1"><span className="text-xs">{locked ? <><Lock size={10} className="inline" /> {tr('Mastery')} {sp.need}</> : fmtMoney(spellCost(sp.tier, !!life.magic.institution))}</span><button className="btn btn-xs" disabled={locked || !awakened || life.ap < 1} onClick={() => act((gg, r) => doLearnSpell(gg, r, sp.id))}>{tr('Learn')}</button></div>)}
                    </div>);
                })}</div>
              </div>
            ))}
          </Panel>
          <Panel title={tr('Forbidden Knowledge')} icon={<Flame size={18} />}>
            <p className="text-sm mb-2">{tr('Texts like')} <i>{FORBIDDEN_TEXTS.slice(0, 3).join('</i>, <i>')}</i> {tr('offer power at a price. Study raises power but also corruption, infamy and harm to your body and mind.')}</p>
            <button className="btn btn-danger btn-sm" disabled={!awakened || life.ap < 1} onClick={() => { if (confirm(tr('Delve into forbidden knowledge? Corruption has lasting costs.'))) act((gg, r) => doForbidden(gg, r)); }}>{tr('Study forbidden texts')}</button>
          </Panel>
        </div>
      </div>
    </div>
  );
}
