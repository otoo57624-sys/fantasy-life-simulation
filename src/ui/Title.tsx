import { useEffect, useRef, useState } from 'react';
import { Dices, Download, FolderOpen, Play, Sparkles, Trash2, Upload } from 'lucide-react';
import { RACE_DEFS, RACE_LIST } from '../data/races';
import { SCHOOL_DEFS } from '../data/magic';
import { appearanceOf, talentsOf } from '../engine/character';
import { newGame } from '../engine/game';
import { ATTRS, CLASSES, type GameState, type Gender, type RaceId, type SocialClass } from '../engine/types';
import { ageOf, fmtMoney, fullName } from '../engine/util';
import { audio } from '../engine/audio';
import { getLang, t } from '../i18n';
import { Bar, Chip, FlagSvg, LangSwitch, Panel } from './kit';
import { Portrait } from './Portrait';
import { SceneBanner } from './shell';
import { useStore } from './store';

function Creator({ onBack }: { onBack: () => void }) {
  const { adopt } = useStore();
  const [race, setRace] = useState<RaceId | ''>('');
  const [cls, setCls] = useState<SocialClass | ''>('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [first, setFirst] = useState('');
  const [seedText, setSeedText] = useState('');
  const [prev, setPrev] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const nonce = useRef(0);
  const roll = (forceRandom = false) => {
    setBusy(true);
    nonce.current++;
    window.setTimeout(() => {
      const seedN = !forceRandom && seedText.trim() ? Number(seedText) || [...seedText].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) : undefined;
      const g = newGame({ seed: seedN, race: race || undefined, cls: cls || undefined, gender: gender || undefined, first: first.trim() || undefined });
      setPrev(g); setBusy(false);
    }, 20);
  };
  useEffect(() => { roll(); /* eslint-disable-next-line */ }, [race, cls, gender, first]);
  const p = prev ? prev.people[prev.playerId] : null;
  const k = prev && p ? prev.world.kingdoms[p.kingdomId] : null;
  const father = prev && p && p.fatherId !== null ? prev.people[p.fatherId] : null;
  const mother = prev && p && p.motherId !== null ? prev.people[p.motherId] : null;
  const sibs = prev && p && father ? father.childIds.filter((id) => id !== p.id).map((id) => prev.people[id]) : [];
  const rd = p ? RACE_DEFS[p.race] : null;
  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-6 anim-fade">
      <div className="flex items-center gap-2 mb-3"><button className="btn btn-ghost btn-sm" onClick={onBack}>{t('← Back')}</button><h2 className="text-2xl text-[var(--gold-light)]">{t('Be Born in Etheria')}</h2></div>
      <div className="grid lg:grid-cols-[320px_1fr] gap-4">
        <Panel title={t("Fate's Preferences")} dark>
          <label className="block mb-2"><span className="pixel text-[0.65rem]">{t('Race')}</span><select value={race} onChange={(e) => setRace(e.target.value as RaceId | '')}><option value="">{t('Random (by birthplace)')}</option>{RACE_LIST.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <label className="block mb-2"><span className="pixel text-[0.65rem]">{t('Family station')}</span><select value={cls} onChange={(e) => setCls(e.target.value as SocialClass | '')}><option value="">{t('Random')}</option>{CLASSES.map((c) => <option key={c} value={c}>{getLang() === 'th' ? t(c) : c[0].toUpperCase() + c.slice(1)}</option>)}</select></label>
          <label className="block mb-2"><span className="pixel text-[0.65rem]">{t('Gender presentation')}</span><select value={gender} onChange={(e) => setGender(e.target.value as Gender | '')}><option value="">{t('Random')}</option><option value="male">{t('Male')}</option><option value="female">{t('Female')}</option><option value="androgynous">{t('Androgynous')}</option></select></label>
          <label className="block mb-2"><span className="pixel text-[0.65rem]">{t('First name (optional)')}</span><input type="text" value={first} onChange={(e) => setFirst(e.target.value.slice(0, 20))} placeholder={t('Leave blank for a fitting name')} /></label>
          <label className="block mb-3"><span className="pixel text-[0.65rem]">{t('World seed (optional)')}</span><input type="text" value={seedText} onChange={(e) => setSeedText(e.target.value)} placeholder={t('Any text or number')} /></label>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-ghost flex-1" disabled={busy} onClick={() => { setSeedText(''); roll(true); }}><Dices size={16} /> {t('Reroll')}</button>
            {seedText.trim() && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => roll()}>{t('Use seed')}</button>}
          </div>
          <p className="muted text-sm mt-3">{t('Each roll generates an entire world with its own kingdoms and history, and a believable family. The seed is preserved in your save.')}</p>
        </Panel>
        {p && prev && k && rd ? (
          <Panel title={<>{t('The Child')} <span className="chip chip-gold ml-2">{t('seed {seed}', { seed: prev.seed })}</span></>} icon={<Sparkles size={18} />}>
            <div className="flex gap-4 flex-wrap">
              <Portrait person={p} year={prev.year} size={150} bg={k.color} />
              <div className="flex-1 min-w-[220px]">
                <h3 className="text-2xl">{fullName(p)}</h3>
                <p className="muted">{rd.name}{p.mixed ? ` (${t('{x} blood', { x: RACE_DEFS[p.mixed].name })})` : ''} · {t(p.gender)} · {t('born {place}', { place: prev.world.settlements[p.settlementId].name })}</p>
                <div className="flex items-center gap-2 my-2"><FlagSvg k={k} size={40} /><span><b>{k.name}</b> <span className="muted">({t(k.government)})</span></span></div>
                <div className="flex flex-wrap gap-1.5 mb-2"><Chip kind="gold">{t('{cls} family', { cls: t(p.cls) })}</Chip>{p.traits.map((tr) => <Chip key={tr}>{t(tr)}</Chip>)}{p.bloodline && <Chip kind="purple">{t('Bloodline: {x}', { x: p.bloodline })}</Chip>}{p.rare.length > 0 && <Chip kind="purple">{t('Rare gift')}</Chip>}</div>
                <p className="text-[0.95rem]">{appearanceOf(p)}</p>
              </div>
            </div>
            <div className="divider" />
            <div className="grid sm:grid-cols-2 gap-x-5 gap-y-1">
              {ATTRS.map((a) => <div key={a} className="stat-row"><span className="capitalize font-semibold text-[0.85rem]">{a === 'magicPotential' && getLang() === 'en' ? 'Magic pot.' : t(a)}</span><Bar value={p.pot?.[a] ?? p.attrs[a]} small /><span className="pixel text-right text-[0.65rem]">{p.pot?.[a] ?? p.attrs[a]}</span></div>)}
            </div>
            <div className="divider" />
            <div className="grid sm:grid-cols-2 gap-3 text-[0.95rem]">
              <div><b>{t('Family')}</b><br />{t('Father')}: {father ? `${fullName(father)} (${RACE_DEFS[father.race].name}, ${father.careerId})` : '—'}<br />{t('Mother')}: {mother ? `${fullName(mother)} (${RACE_DEFS[mother.race].name})` : '—'}<br />{t('Siblings')}: {sibs.length ? sibs.map((s) => `${s.first} (${ageOf(s, prev.year) > 0 ? 'b. ' + s.birthYear : ''})`).join(', ') : t('none yet')}<br />{t('Family wealth')}: {fmtMoney((father?.copper ?? 0) + (mother?.copper ?? 0))}</div>
              <div><b>{t('Magic')}</b><br />{p.school ? <>{t('Affinity')}: <span style={{ color: SCHOOL_DEFS[p.school].color }}>{SCHOOL_DEFS[p.school].icon} {SCHOOL_DEFS[p.school].name}</span> ({p.affinity}/100){p.rare.length > 0 && <><br />{t('A rare ability slumbers within.')}</>}</> : <>{t('No magical affinity — a mundane life, but not a lesser one.')}</>}<br /><b>{t('Talents')}</b><br />{talentsOf(p).join('; ')}</div>
            </div>
            <p className="lore mt-3">{rd.tagline} {rd.lore}</p>
            <div className="flex gap-2 mt-4 flex-wrap"><button className="btn flex-1" disabled={busy} onClick={() => adopt(prev)}><Play size={16} /> {t('Begin this life')}</button><button className="btn btn-ghost" disabled={busy} onClick={() => { setSeedText(''); roll(true); }}><Dices size={16} /> {t('Reroll')}</button></div>
          </Panel>
        ) : <Panel><p className="py-10 text-center muted">{t('Weaving the threads of fate…')}</p></Panel>}
      </div>
    </div>
  );
}

export default function Title() {
  const { saves, load, removeSave, importText, settings, setSettings } = useStore();
  const [mode, setMode] = useState<'menu' | 'create'>('menu');
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="title-bg min-h-screen flex flex-col">
      <div className="absolute inset-x-0 bottom-0 opacity-90 pointer-events-none"><SceneBanner seed={7} stage="Old Age" height={260} /></div>
      <div className="relative flex-1 flex flex-col items-center pt-8 sm:pt-14 pb-72 px-3">
        <div className="absolute top-3 right-3 z-10"><LangSwitch /></div>
        {mode === 'menu' ? (
          <div className="w-full max-w-2xl anim-fade">
            <div className="text-center mb-6">
              <div className="pixel text-[var(--gold-light)] mb-2" style={{ fontSize: '0.75rem' }}>{t('A generational life simulator')}</div>
              <h1 className="logo text-5xl sm:text-7xl text-[var(--gold-light)] leading-none">ETHERIA</h1>
              <div className="logo text-sm sm:text-xl text-[var(--parch-100)] mt-2 tracking-[0.3em]">{t('THE LIVING FANTASY WORLD')}</div>
              <p className="lore mt-4 max-w-xl mx-auto">{t('Be born. Grow. Love, lead, quest and fall. Every life is a story, every decision changes the future, every generation leaves a legacy — and the world keeps turning without you.')}</p>
            </div>
            <Panel dark className="mb-4">
              <div className="flex flex-col gap-2">
                <button className="btn text-lg py-3" onClick={() => { audio.sfx('page'); setMode('create'); }}><Play size={18} /> {t('Begin a New Life')}</button>
                <button className="btn btn-ghost" onClick={() => file.current?.click()}><Upload size={16} /> {t('Import a save file')}</button>
                <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) importText(await f.text()); e.target.value = ''; }} />
                <div className="flex gap-2 items-center justify-between flex-wrap pt-1"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.audio.musicOn} onChange={(e) => { const a = { ...settings.audio, musicOn: e.target.checked }; setSettings({ ...settings, audio: a }); audio.configure(a); if (e.target.checked) audio.userStart(); }} /> {t('Atmospheric music (optional)')}</label></div>
              </div>
            </Panel>
            <Panel title="Saved Lives" icon={<FolderOpen size={18} />} dark>
              {saves.length === 0 ? <p className="muted">{t('No saved lives yet. Your progress is saved automatically in this browser.')}</p> : (
                <div className="flex flex-col gap-2">{saves.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 p-2 bg-[var(--navy-800)] border-2 border-[#05070f] flex-wrap">
                    <div className="flex-1 min-w-[160px]"><div className="font-bold">{s.name}</div><div className="pixel text-[0.6rem] text-[#9aa6d6]">{t('{character} · {race} · YD {year} · gen {gen} · {date}', { character: s.character, race: RACE_DEFS[s.race as RaceId]?.name ?? '', year: s.year, gen: s.generation, date: new Date(s.updatedAt).toLocaleDateString() })}</div></div>
                    <button className="btn btn-sm" onClick={() => void load(s.id)}><Download size={14} /> {t('Load')}</button>
                    <button className="btn btn-danger btn-sm" onClick={() => { if (confirm(t('Delete "{name}"?', { name: s.name }))) void removeSave(s.id); }} aria-label={t('Delete save')}><Trash2 size={14} /></button>
                  </div>))}</div>
              )}
            </Panel>
          </div>
        ) : <div className="w-full"><Creator onBack={() => setMode('menu')} /></div>}
      </div>
    </div>
  );
}


