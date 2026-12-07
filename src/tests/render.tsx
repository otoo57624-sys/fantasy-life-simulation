// UI smoke test: server-renders every page with real game states (young, adult, old, mage, ruler) to catch runtime errors.
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { StoreProvider, useStore, type Page } from '../ui/store';
import { newGame } from '../engine/game';
import { advanceYears } from '../engine/simulation';
import { resolveEvent } from '../engine/eventEngine';
import { RNG } from '../engine/rng';
import Overview from '../ui/pages/Overview';
import CharacterPage from '../ui/pages/Character';
import { FamilyPage, RelationshipsPage } from '../ui/pages/Social';
import CareerPage from '../ui/pages/Career';
import MagicPage from '../ui/pages/Magic';
import InventoryPage from '../ui/pages/Inventory';
import { MapPage, AdventurePage } from '../ui/pages/World';
import KingdomsPage from '../ui/pages/Kingdoms';
import { HistoryPage, AchievementsPage, CodexPage } from '../ui/pages/Chronicle';
import SettingsPage from '../ui/pages/Settings';
import { EventModal, DeathModal, Header, Sidebar, BottomNav } from '../ui/shell';
import Title from '../ui/Title';
import type { GameState } from '../engine/types';

const pages: Record<string, () => ReactElement> = {
  overview: Overview, character: CharacterPage, family: FamilyPage, relationships: RelationshipsPage, career: CareerPage, magic: MagicPage, inventory: InventoryPage,
  map: MapPage, adventure: AdventurePage, kingdoms: KingdomsPage, history: HistoryPage, achievements: AchievementsPage, codex: CodexPage, settings: SettingsPage,
};
let fails = 0, rendered = 0;
function render(name: string, g: GameState, C: () => ReactElement) {
  try {
    const html = renderToString(<StoreProvider initialGame={g}><C /></StoreProvider>);
    if (html.length < 50) throw new Error('empty render');
    rendered++;
  } catch (e) { fails++; console.error(`FAIL render ${name}:`, (e as Error).stack?.split('\n').slice(0, 4).join('\n')); }
}
function states(): [string, GameState][] {
  const out: [string, GameState][] = [];
  for (const [label, seed, years] of [['newborn', 11, 0], ['child', 12, 8], ['adult', 13, 30], ['elder', 14, 70], ['mage', 15, 24], ['royal', 16, 20]] as [string, number, number][]) {
    const g = label === 'royal' ? newGame({ seed, cls: 'royal' }) : label === 'mage' ? newGame({ seed, race: 'highElf' }) : newGame({ seed });
    const rr = new RNG(seed);
    let left = years, guard = 0;
    while (left > 0 && guard++ < 200 && !g.deathSummary) {
      if (g.pending) { const ok = g.pending.choices.map((c, i) => (c.disabled ? -1 : i)).filter((i) => i >= 0); const r2 = new RNG(g.rng); resolveEvent(g, r2, ok.length ? rr.pick(ok) : 0); g.rng = r2.s; g.result = null; continue; }
      const res = advanceYears(g, 1); left -= res.ran;
    }
    out.push([label, g]);
  }
  return out;
}
for (const [label, g] of states()) {
  for (const [name, C] of Object.entries(pages)) render(`${label}/${name}`, g, C);
  render(`${label}/shell`, g, () => <><Header /><Sidebar /><BottomNav /><EventModal /><DeathModal /></>);
}
// pending event + result + death modals
{
  const g = newGame({ seed: 77 });
  for (let i = 0; i < 40 && !g.pending; i++) advanceYears(g, 1);
  if (g.pending) render('pending-event', g, () => <EventModal />); else console.log('  (no pending event produced)');
  const g2 = newGame({ seed: 78 });
  let guard = 0;
  while (!g2.deathSummary && guard++ < 400) { if (g2.pending) { const r2 = new RNG(g2.rng); resolveEvent(g2, r2, 0); g2.rng = r2.s; g2.result = null; } else advanceYears(g2, 10); }
  if (g2.deathSummary) render('death', g2, () => <DeathModal />);
  const g3 = newGame({ seed: 79 });
  g3.result = { title: 'T', text: 'x', deltas: ['+1 Health'], cat: 'Adventure' };
  render('result', g3, () => <EventModal />);
}
render('title', newGame({ seed: 5 }), () => <Title />);
void useStore; void (null as unknown as Page);
console.log(`rendered ${rendered} views, ${fails} failures`);
process.exit(fails ? 1 : 0);
