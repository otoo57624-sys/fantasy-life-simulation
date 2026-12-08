import type { ReactNode } from 'react';
import { BookOpen, Crown, Flag as FlagIcon, Home, Map as MapIcon, Package, ScrollText, Settings, Sparkles, Swords, Trophy, User, Users, Briefcase, Heart, Library, Compass, Globe } from 'lucide-react';
import { LANGS, t } from '../i18n';
import { useStore, type Page } from './store';
import type { Kingdom } from '../engine/types';

export const NAV: { id: Page; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Home size={18} /> },
  { id: 'character', label: 'Character', icon: <User size={18} /> },
  { id: 'family', label: 'Family', icon: <Users size={18} /> },
  { id: 'relationships', label: 'Relationships', icon: <Heart size={18} /> },
  { id: 'career', label: 'Career', icon: <Briefcase size={18} /> },
  { id: 'magic', label: 'Magic', icon: <Sparkles size={18} /> },
  { id: 'inventory', label: 'Inventory', icon: <Package size={18} /> },
  { id: 'map', label: 'World Map', icon: <MapIcon size={18} /> },
  { id: 'adventure', label: 'Adventure', icon: <Swords size={18} /> },
  { id: 'kingdoms', label: 'Kingdoms', icon: <Crown size={18} /> },
  { id: 'history', label: 'History', icon: <ScrollText size={18} /> },
  { id: 'achievements', label: 'Achievements', icon: <Trophy size={18} /> },
  { id: 'codex', label: 'Codex', icon: <Library size={18} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
];
export const Icons = { BookOpen, FlagIcon, Compass };

export function Panel({ title, icon, children, dark = false, className = '', right }: { title?: ReactNode; icon?: ReactNode; children: ReactNode; dark?: boolean; className?: string; right?: ReactNode }) {
  return (
    <section className={`${dark ? 'panel-dark' : 'panel'} p-3 sm:p-4 anim-fade ${className}`}>
      {title && <h3 className="panel-title">{icon}<span className="flex-1">{typeof title === 'string' ? t(title) : title}</span>{right}</h3>}
      {children}
    </section>
  );
}
export function Bar({ value, max = 100, color = '#d4a63c', small = false, label }: { value: number; max?: number; color?: string; small?: boolean; label?: string }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return <div className={`bar ${small ? 'bar-sm' : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemax={max}><span style={{ width: `${w}%`, ['--bar' as string]: color }} /></div>;
}
export function Stat({ label, value, color, max = 100, hint }: { label: string; value: number; color?: string; max?: number; hint?: string }) {
  return (
    <div className="stat-row" title={hint}>
      <span className="font-semibold capitalize">{t(label)}</span>
      <Bar value={value} max={max} color={color} small label={label} />
      <span className="pixel text-right" style={{ fontSize: '0.7rem' }}>{Math.round(value)}</span>
    </div>
  );
}
export function Chip({ children, kind = '' }: { children: ReactNode; kind?: '' | 'gold' | 'red' | 'green' | 'purple' | 'dark' }) {
  return <span className={`chip ${kind ? 'chip-' + kind : ''}`}>{children}</span>;
}
export function Tabs<T extends string>({ tabs, value, onChange, dark }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void; dark?: boolean }) {
  return <div className={`tabs ${dark ? 'dark-tabs' : ''}`} role="tablist">{tabs.map((tb) => <button key={tb.id} role="tab" aria-selected={value === tb.id} className={`tab ${value === tb.id ? 'active' : ''}`} onClick={() => onChange(tb.id)}>{t(tb.label)}</button>)}</div>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="muted italic py-3 text-center">{typeof children === 'string' ? t(children) : children}</p>; }
export function PageHeader({ icon, title, sub }: { icon?: ReactNode; title: string; sub?: string }) {
  return <div className="mb-3 anim-fade"><h1 className="text-2xl sm:text-3xl flex items-center gap-2 text-[var(--gold-light)]">{icon}{t(title)}</h1>{sub && <p className="mt-1 italic text-[#9aa6d6]">{t(sub)}</p>}</div>;
}
export const FLAG_SYMBOLS = 8;
export function FlagSvg({ k, size = 44 }: { k: Pick<Kingdom, 'flag'>; size?: number }) {
  const { pattern, c1, c2, symbol } = k.flag;
  const w = size, h = Math.round(size * 0.68);
  return (
    <svg width={w} height={h} viewBox="0 0 44 30" shapeRendering="crispEdges" style={{ border: '2px solid #2a1c10', background: c1, flexShrink: 0 }} aria-hidden>
      {pattern === 0 && <rect x="0" y="15" width="44" height="15" fill={c2} />}
      {pattern === 1 && <rect x="22" y="0" width="22" height="30" fill={c2} />}
      {pattern === 2 && <><rect x="0" y="12" width="44" height="6" fill={c2} /><rect x="19" y="0" width="6" height="30" fill={c2} /></>}
      {pattern === 3 && <polygon points="0,30 44,0 44,30" fill={c2} />}
      {pattern === 4 && <polygon points="0,0 22,15 0,30 0,24 14,15 0,6" fill={c2} />}
      {pattern === 5 && <><rect x="0" y="0" width="22" height="15" fill={c2} /><rect x="22" y="15" width="22" height="15" fill={c2} /></>}
      <g fill={pattern === 3 || pattern === 1 ? '#f4e8c0' : '#f4e8c0'} stroke="#2a1c10" strokeWidth="1">
        {symbol === 0 && <circle cx="22" cy="15" r="6" />}
        {symbol === 1 && <polygon points="22,6 25,13 33,13 27,18 29,26 22,21 15,26 17,18 11,13 19,13" />}
        {symbol === 2 && <polygon points="22,6 31,24 13,24" />}
        {symbol === 3 && <polygon points="22,5 30,15 22,25 14,15" />}
        {symbol === 4 && <><rect x="19" y="6" width="6" height="18" /><rect x="14" y="11" width="16" height="5" /></>}
        {symbol === 5 && <path d="M30 8a9 9 0 1 0 0 14a7 7 0 1 1 0-14z" />}
        {symbol === 6 && <><rect x="14" y="14" width="16" height="10" /><rect x="14" y="9" width="4" height="5" /><rect x="20" y="9" width="4" height="5" /><rect x="26" y="9" width="4" height="5" /></>}
        {symbol === 7 && <path d="M12 22 L22 6 L32 22 L22 17z" />}
      </g>
    </svg>
  );
}

/** Language picker (English / ไทย). Stored in settings.lang and applied game-wide. */
export function LangSwitch({ className = '' }: { className?: string }) {
  const { settings, setSettings } = useStore();
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} role="group" aria-label={t('Language')}>
      <Globe size={16} className="text-[var(--gold-light)]" />
      {LANGS.map((l) => (
        <button key={l.id} className={`btn btn-xs ${settings.lang === l.id ? '' : 'btn-ghost'}`} aria-pressed={settings.lang === l.id} onClick={() => setSettings({ ...settings, lang: l.id })}>{l.label}</button>
      ))}
    </div>
  );
}
