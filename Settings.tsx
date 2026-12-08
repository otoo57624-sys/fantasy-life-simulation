import { useRef, useState } from 'react';
import { Download, Pencil, Save, Settings as Cog, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import { audio } from '../../engine/audio';
import { loadSave, exportSave } from '../../engine/save';
import { t } from '../../i18n';
import { Chip, LangSwitch, PageHeader, Panel, Tabs } from '../kit';
import { useStore } from '../store';

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

// [bold part, rest of the sentence] — both are translation keys
const HOW_TO: [string, string][] = [
  ['Advance time', ' with +1, +2, +5 or +10 years. The simulation stops by itself when a decision needs you or your character dies.'],
  ['Choose your yearly focus', ' on the Overview (study, train, magic, work, socialize, adventure, rest). It steers growth and which events find you.'],
  ['Spend your 3 yearly actions', ' on relationships, training, crafting, quests, spells or trade. They refresh each year.'],
  ['Shape the world:', ' diplomats broker peace, generals sway wars, heroes and founders change history. The world keeps evolving without you.'],
  ['Generations:', ' when a life ends, pick an heir to continue — wealth, property, heirlooms, bloodline and reputation pass on. The world never resets.'],
  ['Saves:', ' autosave is on by default. Use Export to keep a backup file.'],
];

export default function SettingsPage() {
  const { game, settings, setSettings, saves, saveNow, saveCopy, removeSave, rename, load, importText, exportCurrent, closeGame, saveStatus, notify } = useStore();
  const [tab, setTab] = useState<'saves' | 'audio' | 'display' | 'about'>('saves');
  const file = useRef<HTMLInputElement>(null);
  const a = settings.audio;
  const setAudio = (patch: Partial<typeof a>, start = false) => { const na = { ...a, ...patch }; setSettings({ ...settings, audio: na }); audio.configure(na); if (start) audio.userStart(); };
  return (
    <div>
      <PageHeader icon={<Cog />} title={t('Settings & Saves')} sub={t('Autosave keeps your life safe in this browser (IndexedDB). Export files to back up or move to another device.')} />
      <Panel title={t('Language')} dark className="mb-3">
        <LangSwitch />
        <p className="text-sm muted mt-2">{t('Choose the language of the game interface. Story events and world data are still being translated and may stay in English.')}</p>
      </Panel>
      <Tabs tabs={[{ id: 'saves', label: t('Saves') }, { id: 'audio', label: t('Audio') }, { id: 'display', label: t('Display') }, { id: 'about', label: t('How to Play') }]} value={tab} onChange={setTab} dark />
      {tab === 'saves' && (
        <div className="grid lg:grid-cols-[320px_1fr] gap-3">
          <Panel title={t('Current Game')} icon={<Save size={18} />}>
            {game && <><p><b>{game.name}</b></p><p className="text-sm muted">{t('Seed {seed} · save v{version} · year {year}', { seed: game.seed, version: game.version, year: game.year })}</p><p className="text-sm muted mb-2">{saveStatus || t('Not yet saved this session.')}</p></>}
            <label className="flex items-center gap-2 mb-3"><input type="checkbox" checked={settings.autosave} onChange={(e) => setSettings({ ...settings, autosave: e.target.checked })} /> {t('Automatic saving')}</label>
            <div className="flex flex-col gap-2">
              <button className="btn" onClick={() => void saveNow()}><Save size={15} /> {t('Save now')}</button>
              <button className="btn btn-parch" onClick={() => void saveCopy()}>{t('Save to a new slot')}</button>
              <button className="btn btn-parch" onClick={() => game && download(`etheria-${game.name.replace(/\W+/g, '-')}-YD${game.year}.json`, exportCurrent())}><Download size={15} /> {t('Export to file')}</button>
              <button className="btn btn-parch" onClick={() => file.current?.click()}><Upload size={15} /> {t('Import from file')}</button>
              <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) importText(await f.text()); e.target.value = ''; }} />
              <button className="btn btn-ghost" onClick={closeGame}>{t('Return to title')}</button>
            </div>
          </Panel>
          <Panel title={`${t('Save Slots')} (${saves.length})`}>
            {saves.length === 0 && <p className="muted">{t('No saves yet.')}</p>}
            <div className="flex flex-col gap-2">{saves.map((s) => (
              <div key={s.id} className={`p-2.5 border-2 ${game?.slotId === s.id ? 'border-[var(--gold-dark)] bg-[#fff2c0]' : 'border-[var(--parch-300)] bg-[var(--parch-50)]'}`}>
                <div className="flex flex-wrap items-center gap-2"><div className="flex-1 min-w-[180px]"><b>{s.name}</b> {game?.slotId === s.id && <Chip kind="gold">{t('active')}</Chip>}<div className="text-xs muted">{t('{character} · YD {year} · gen {gen} · seed {seed}', { character: s.character, year: s.year, gen: s.generation, seed: s.seed })} · {new Date(s.updatedAt).toLocaleString()}</div></div>
                  <button className="btn btn-xs" onClick={() => void load(s.id)}>{t('Load')}</button>
                  <button className="btn btn-xs btn-parch" onClick={() => { const n = prompt(t('Rename save'), s.name); if (n && n.trim()) void rename(s.id, n.trim().slice(0, 40)); }}><Pencil size={11} /> {t('Rename')}</button>
                  <button className="btn btn-xs btn-parch" onClick={async () => { try { const gm = await loadSave(s.id); download(`etheria-${s.name.replace(/\W+/g, '-')}.json`, exportSave(gm)); } catch (e) { notify((e as Error).message, 'bad'); } }}><Download size={11} /></button>
                  <button className="btn btn-xs btn-danger" onClick={() => { if (confirm(t('Delete "{name}" permanently?', { name: s.name }))) void removeSave(s.id); }} aria-label={t('Delete')}><Trash2 size={11} /></button></div>
              </div>))}</div>
          </Panel>
        </div>
      )}
      {tab === 'audio' && (
        <Panel title={t('Atmosphere')} icon={a.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}>
          <p className="text-sm muted mb-3">{t('Audio is synthesized in your browser and never plays until you enable it. Interface sounds only play in response to your actions.')}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block mb-3"><span className="font-semibold">{t('Master volume')} ({Math.round(a.master * 100)}%)</span><input type="range" min={0} max={1} step={0.05} value={a.master} onChange={(e) => setAudio({ master: Number(e.target.value) })} /></label>
              <label className="block mb-3"><span className="font-semibold">{t('Music & ambience')} ({Math.round(a.music * 100)}%)</span><input type="range" min={0} max={1} step={0.05} value={a.music} onChange={(e) => setAudio({ music: Number(e.target.value) })} /></label>
              <label className="block mb-3"><span className="font-semibold">{t('Interface & magic effects')} ({Math.round(a.sfx * 100)}%)</span><input type="range" min={0} max={1} step={0.05} value={a.sfx} onChange={(e) => setAudio({ sfx: Number(e.target.value) })} /></label></div>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2"><input type="checkbox" checked={a.muted} onChange={(e) => setAudio({ muted: e.target.checked })} /> {t('Mute everything')}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={a.musicOn} onChange={(e) => setAudio({ musicOn: e.target.checked }, e.target.checked)} /> {t('Fantasy ambient music')}</label>
              <label className="block"><span className="font-semibold">{t('Ambience')}</span><select value={a.ambience} onChange={(e) => setAudio({ ambience: e.target.value as typeof a.ambience }, e.target.value !== 'none')}><option value="none">{t('None')}</option><option value="town">{t('Medieval town murmur')}</option><option value="wind">{t('Open wind')}</option></select></label>
              <div className="flex gap-2 flex-wrap mt-1"><button className="btn btn-sm" onClick={() => audio.sfx('click')}>{t('Click')}</button><button className="btn btn-sm" onClick={() => audio.sfx('magic')}>{t('Magic')}</button><button className="btn btn-sm" onClick={() => audio.sfx('event')}>{t('Event')}</button><button className="btn btn-sm" onClick={() => audio.sfx('coin')}>{t('Coin')}</button></div></div>
          </div>
        </Panel>
      )}
      {tab === 'display' && (
        <Panel title={t('Display & Accessibility')}>
          <label className="block mb-3 max-w-md"><span className="font-semibold">{t('Text size')} ({Math.round(settings.textScale * 100)}%)</span><input type="range" min={0.85} max={1.35} step={0.05} value={settings.textScale} onChange={(e) => setSettings({ ...settings, textScale: Number(e.target.value) })} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={settings.reduceMotion} onChange={(e) => setSettings({ ...settings, reduceMotion: e.target.checked })} /> {t('Reduce motion (disables animations)')}</label>
        </Panel>
      )}
      {tab === 'about' && (
        <Panel title={t('How to Play')}>
          <ul className="list-disc pl-5 space-y-1.5">
            {HOW_TO.map(([bold, rest], i) => <li key={i}><b>{t(bold)}</b>{t(rest)}</li>)}
          </ul>
        </Panel>
      )}
    </div>
  );
}
