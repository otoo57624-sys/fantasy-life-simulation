import { t as tr } from '../../i18n';
import { useState } from 'react';
import { Hammer, Home, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { DIETS, HOUSING, ITEMS, ITEM_BY_ID, PROPERTY_TYPES, RECIPES } from '../../data/items';
import { buyItem, buyProp, craft, equipItem, restAction, sellItem, sellProp, setHousing, setLifestyle, tradeVenture, useItem } from '../../actions-bridge';
import { marketPrice, propertyPrice, sellPrice } from '../../engine/economy';
import { countItem, equipTotals } from '../../engine/inventory';
import type { ItemCat } from '../../engine/types';
import { fmtMoney } from '../../engine/util';
import { Chip, Empty, PageHeader, Panel, Tabs } from '../kit';
import { useMe, useStore } from '../store';

const CATS: ItemCat[] = ['weapon', 'armor', 'clothing', 'potion', 'material', 'book', 'artifact', 'collectible', 'quest'];
const RARITY: Record<string, '' | 'green' | 'purple' | 'gold'> = { common: '', uncommon: 'green', rare: 'purple', legendary: 'gold' };

function ItemProps({ id }: { id: string }) {
  const d = ITEM_BY_ID[id];
  const bits: string[] = [];
  if (d.power) bits.push(`+${d.power} ${tr('power')}`);
  if (d.defense) bits.push(`+${d.defense} ${tr('defense')}`);
  if (d.mana) bits.push(`+${d.mana} ${tr('max mana')}`);
  if (d.attrs) for (const [k, v] of Object.entries(d.attrs)) bits.push(`+${v} ${tr(k)}`);
  if (d.skills) for (const [k, v] of Object.entries(d.skills)) bits.push(`+${v} ${tr(k)}`);
  return bits.length ? <div className="text-xs text-green-900">{bits.join(' · ')}</div> : null;
}

export default function InventoryPage() {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const [tab, setTab] = useState<'items' | 'market' | 'craft' | 'property' | 'living'>('items');
  const [cat, setCat] = useState<ItemCat | 'all'>('all');
  const [stake, setStake] = useState(5000);
  const eq = equipTotals(life);
  const kid = p.kingdomId;
  const mk = g.world.market;
  const items = life.inventory.filter((s) => cat === 'all' || ITEM_BY_ID[s.id]?.cat === cat);
  return (
    <div>
      <PageHeader icon={<Package />} title={tr('Inventory & Economy')} sub={`Purse: ${fmtMoney(life.copper)} · 1 gold = 100 silver = 10,000 copper · market inflation ×${mk.inflation.toFixed(2)}`} />
      <Tabs tabs={[{ id: 'items', label: 'Belongings' }, { id: 'market', label: 'Market' }, { id: 'craft', label: 'Crafting' }, { id: 'property', label: 'Property' }, { id: 'living', label: 'Living & Trade' }]} value={tab} onChange={setTab} dark />
      {tab === 'items' && (
        <Panel title={tr('Your Belongings')} icon={<Package size={18} />} right={<span className="chip">{tr('Power')} {eq.power} · Defense {eq.defense}</span>}>
          <div className="flex flex-wrap gap-1 mb-3"><button className={`tab ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>{tr('All')}</button>{CATS.map((c) => <button key={c} className={`tab ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
          {items.length === 0 ? <Empty>{tr('Nothing here yet.')}</Empty> : (
            <div className="grid md:grid-cols-2 gap-2">{items.map((s) => { const d = ITEM_BY_ID[s.id]; if (!d) return null; return (
              <div key={s.id} className={`p-2.5 border-2 ${s.equipped ? 'border-[var(--gold-dark)] bg-[#fff2c0]' : 'border-[var(--parch-300)] bg-[var(--parch-50)]'}`}>
                <div className="flex justify-between gap-2"><b>{tr(d.name)} {s.qty > 1 && `×${s.qty}`}</b><span className="flex gap-1"><Chip kind={RARITY[d.rarity]}>{d.rarity}</Chip><Chip>{d.cat}</Chip></span></div>
                <p className="text-sm muted">{tr(d.desc)}</p><ItemProps id={s.id} />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {d.slot && <button className="btn btn-xs" onClick={() => act((gg) => equipItem(gg, s.id, !s.equipped))}>{s.equipped ? tr('Unequip') : tr('Equip')}</button>}
                  {d.use && <button className="btn btn-xs btn-parch" onClick={() => act((gg, r) => useItem(gg, r, s.id))}>{tr(d.use.label)}</button>}
                  {d.cat !== 'quest' && <button className="btn btn-xs btn-ghost" onClick={() => act((gg) => sellItem(gg, s.id))}>{tr('Sell')} {fmtMoney(sellPrice(g, s.id, kid))}</button>}
                </div>
              </div>); })}</div>
          )}
        </Panel>
      )}
      {tab === 'market' && (
        <div className="grid lg:grid-cols-[1fr_260px] gap-3">
          <Panel title={tr('Marketplace')} icon={<ShoppingBag size={18} />}>
            <div className="grid md:grid-cols-2 gap-2">{ITEMS.filter((i) => i.shop).map((d) => { const price = marketPrice(g, d.id, kid); return (
              <div key={d.id} className="p-2 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
                <div className="flex justify-between gap-2"><b>{tr(d.name)}</b><Chip>{d.cat}</Chip></div><p className="text-xs muted">{tr(d.desc)}</p><ItemProps id={d.id} />
                <div className="flex justify-between items-center mt-1"><b>{fmtMoney(price)}</b><button className="btn btn-xs" disabled={life.copper < price} onClick={() => act((gg) => buyItem(gg, d.id))}>{tr('Buy')}</button></div>
              </div>); })}</div>
          </Panel>
          <Panel title={tr('Price Index')} icon={<TrendingUp size={18} />} dark>
            <p className="text-sm muted mb-2">{tr('Prices drift with war, plague and harvests, and revert slowly. They are bounded to prevent runaway inflation.')}</p>
            {CATS.map((c) => <div key={c} className="flex justify-between text-sm"><span className="capitalize">{c}</span><b className={mk.index[c] > 1.08 ? 'text-red-300' : mk.index[c] < 0.94 ? 'text-green-300' : ''}>×{mk.index[c].toFixed(2)}</b></div>)}
            <div className="divider" /><p className="text-xs">{tr('Local wealth of')} {tr(g.world.kingdoms[kid].name)} {tr('adjusts prices. Selling returns about 55% of market value.')}</p>
          </Panel>
        </div>
      )}
      {tab === 'craft' && (
        <Panel title={tr('Workshop')} icon={<Hammer size={18} />} right={<span className="muted text-xs">{tr('Crafting costs 1 action')}</span>}>
          <div className="grid md:grid-cols-2 gap-2">{RECIPES.map((r) => { const ok = life.skills[r.skill] >= r.level && Object.entries(r.needs).every(([id, n]) => countItem(life, id) >= n); return (
            <div key={r.id} className="p-2.5 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]">
              <b>{tr(r.name)}</b><div className="text-sm muted">→ {tr(ITEM_BY_ID[r.out].name)}</div>
              <div className="text-xs">{tr('Needs:')} {Object.entries(r.needs).map(([id, n]) => `${n}× ${tr(ITEM_BY_ID[id].name)} (${countItem(life, id)})`).join(', ')}</div>
              <div className="text-xs">{tr('Skill:')} {r.skill} {r.level} (you {Math.round(life.skills[r.skill])})</div>
              <button className="btn btn-xs mt-1" disabled={!ok || life.ap < 1} onClick={() => act((gg, rr) => craft(gg, rr, r.id))}>{tr('Craft')}</button>
            </div>); })}</div>
          <p className="muted text-sm mt-2">{tr('Buy raw materials in the Market, or loot them from monsters and ruins.')}</p>
        </Panel>
      )}
      {tab === 'property' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Panel title={tr('Your Property')} icon={<Home size={18} />}>
            {life.property.length === 0 ? <Empty>{tr('You own no property.')}</Empty> : life.property.map((pr) => <div key={pr.id} className="p-2 mb-2 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]"><b>{tr(pr.name)}</b><div className="text-sm muted">{tr('Value')} {fmtMoney(pr.value)} · {tr(g.world.kingdoms[pr.kingdomId]?.name)}</div><button className="btn btn-xs btn-ghost mt-1" onClick={() => act((gg) => sellProp(gg, pr.id))}>Sell ({fmtMoney(Math.round(pr.value * 0.85))})</button></div>)}
            <p className="text-sm muted">Properties earn rent (shops earn trade income) but cost 1.2% of value per year in upkeep.</p>
          </Panel>
          <Panel title={tr('Property for Sale in {place}', { place: g.world.settlements[p.settlementId].name })}>
            {PROPERTY_TYPES.map((t) => { const price = propertyPrice(g, p, t.kind); return <div key={tr(t.kind)} className="p-2 mb-2 border-2 border-[var(--parch-300)] bg-[var(--parch-50)]"><b>{tr(t.name)}</b><div className="text-sm muted">{tr(t.desc)} Yield ~{(t.rent * 100).toFixed(1)}{tr('%/yr.')}</div><div className="flex justify-between items-center mt-1"><b>{fmtMoney(price)}</b><button className="btn btn-xs" disabled={life.copper < price} onClick={() => act((gg) => buyProp(gg, t.kind))}>{tr('Buy')}</button></div></div>; })}
          </Panel>
        </div>
      )}
      {tab === 'living' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Panel title={tr('Standard of Living')}>
            <h4 className="font-bold mb-1">{tr('Food & comfort')}</h4>
            <div className="grid gap-1.5">{DIETS.map((d, i) => <button key={tr(d.name)} className={`choice-btn ${life.lifestyle === i ? '!bg-[var(--gold-light)]' : ''}`} onClick={() => act((gg) => setLifestyle(gg, i), { silent: true })}><span><b>{tr(d.name)}</b> — {fmtMoney(d.cost)}{tr('/yr')}<small className="block muted font-normal">{tr(d.desc)}</small></span>{life.lifestyle === i && <Chip kind="gold">{tr('Current')}</Chip>}</button>)}</div>
            <h4 className="font-bold mt-3 mb-1">{tr('Housing')}</h4>
            <div className="grid gap-1.5">{HOUSING.map((h) => <button key={h.id} className={`choice-btn ${life.housing === h.id ? '!bg-[var(--gold-light)]' : ''}`} onClick={() => act((gg) => setHousing(gg, h.id))}><span><b>{tr(h.name)}</b> — {fmtMoney(h.cost)}{tr('/yr')}<small className="block muted font-normal">{tr(h.desc)}</small></span>{life.housing === h.id && <Chip kind="gold">{tr('Current')}</Chip>}</button>)}</div>
            <p className="text-sm muted mt-2">{tr('Last year: income')} {fmtMoney(life.flags.lastIncome ?? 0)}, costs & taxes {fmtMoney(life.flags.lastCost ?? 0)}. Tax in {tr(g.world.kingdoms[kid].name)}: {g.world.kingdoms[kid].tax}%.</p>
          </Panel>
          <Panel title={tr('Trade Venture & Rest')} icon={<TrendingUp size={18} />}>
            <p className="text-sm mb-2">Stake coin on a trading venture. Success depends on your commerce skill, local wealth and fortune. (1 action)</p>
            <div className="flex gap-2 mb-2"><input type="number" min={100} step={500} value={stake} onChange={(e) => setStake(Math.max(0, Number(e.target.value)))} aria-label={tr('Stake in copper')} /><span className="self-center muted text-sm whitespace-nowrap">{tr('copper')}</span></div>
            <button className="btn" disabled={life.ap < 1 || stake <= 0 || life.copper < stake} onClick={() => act((gg, r) => tradeVenture(gg, r, stake))}>{tr('Invest')} {fmtMoney(stake)}</button>
            <div className="divider" />
            <p className="text-sm mb-2">Take a season of rest to recover health and spirit. (1 action)</p>
            <button className="btn btn-parch" disabled={life.ap < 1} onClick={() => act((gg) => restAction(gg))}>{tr('Rest')}</button>
          </Panel>
        </div>
      )}
    </div>
  );
}
