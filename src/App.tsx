import { Component, type ReactNode } from 'react';
import { StoreProvider, useStore } from './ui/store';
import Title from './ui/Title';
import { BottomNav, DeathModal, EventModal, Header, PendingBanner, SceneBanner, Sidebar, Toasts } from './ui/shell';
import { stageOf } from './engine/util';
import Overview from './ui/pages/Overview';
import CharacterPage from './ui/pages/Character';
import { FamilyPage, RelationshipsPage } from './ui/pages/Social';
import CareerPage from './ui/pages/Career';
import MagicPage from './ui/pages/Magic';
import InventoryPage from './ui/pages/Inventory';
import { MapPage, AdventurePage } from './ui/pages/World';
import KingdomsPage from './ui/pages/Kingdoms';
import { HistoryPage, AchievementsPage, CodexPage } from './ui/pages/Chronicle';
import SettingsPage from './ui/pages/Settings';

class Boundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (this.state.err) return <div className="panel p-6 m-4"><h2 className="text-xl mb-2">Something went astray</h2><p className="mb-3">{this.state.err.message}</p><button className="btn" onClick={() => this.setState({ err: null })}>Try again</button></div>;
    return this.props.children;
  }
}

function Root() {
  const { game, page } = useStore();
  if (!game) return <><Title /><Toasts /></>;
  const p = game.people[game.playerId];
  const view = {
    overview: <Overview />, character: <CharacterPage />, family: <FamilyPage />, relationships: <RelationshipsPage />, career: <CareerPage />, magic: <MagicPage />, inventory: <InventoryPage />,
    map: <MapPage />, adventure: <AdventurePage />, kingdoms: <KingdomsPage />, history: <HistoryPage />, achievements: <AchievementsPage />, codex: <CodexPage />, settings: <SettingsPage />,
  }[page];
  return (
    <div className="app-bg min-h-screen">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 min-w-0 pb-24 lg:pb-8">
          <div className="opacity-90"><SceneBanner seed={game.world.kingdoms[p.kingdomId]?.id ?? 1} stage={stageOf(p, game.year)} height={86} /></div>
          <div className="max-w-6xl mx-auto p-2.5 sm:p-5">
            <PendingBanner />
            <Boundary key={page}>{view}</Boundary>
          </div>
        </main>
      </div>
      <BottomNav />
      <EventModal />
      <DeathModal />
      <Toasts />
    </div>
  );
}

export default function App() {
  return <StoreProvider><Boundary><Root /></Boundary></StoreProvider>;
}
