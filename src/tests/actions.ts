// Fuzz-tests every player action for crashes and broken invariants. Run: npx tsx src/tests/actions.ts
import { RNG } from '../engine/rng';
import { newGame } from '../engine/game';
import { advanceYears, checkFatal } from '../engine/simulation';
import { resolveEvent } from '../engine/eventEngine';
import * as A from '../engine/actions';
import { ITEMS, RECIPES, PROPERTY_TYPES } from '../data/items';
import { CAREER_LIST } from '../data/careers';
import { SPELLS } from '../data/magic';
import { EDU_IDS, SCHOOLS, type GameState } from '../engine/types';
import { lifeOf, me } from '../engine/util';
import { addItem } from '../engine/inventory';

let fails = 0, calls = 0, okCalls = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error('FAIL', m); } };
function call(name: string, fn: () => A.ActionResult | void) {
  try { const r = fn(); calls++; if (r && r.ok) okCalls++; } catch (e) { fails++; console.error(`FAIL action ${name} threw:`, (e as Error).stack?.split('\n').slice(0, 3).join(' | ')); }
}
for (let seed = 1; seed <= 25; seed++) {
  const g: GameState = newGame({ seed: seed * 313, race: seed % 3 === 0 ? 'highElf' : undefined });
  const rr = new RNG(seed);
  let guard = 0;
  while (!g.deathSummary && g.year < 1000 + 24 && guard++ < 200) {
    if (g.pending) { const en = g.pending.choices.map((c, i) => (c.disabled ? -1 : i)).filter((i) => i >= 0); const r2 = new RNG(g.rng); resolveEvent(g, r2, en.length ? rr.pick(en) : 0); g.rng = r2.s; g.result = null; checkFatal(g, r2); continue; }
    advanceYears(g, 1);
  }
  if (g.deathSummary) continue;
  const life = lifeOf(g);
  life.copper += 3000000;
  for (const i of ITEMS) addItem(life, i.id, 2);
  const r = new RNG(seed * 7);
  for (let round = 0; round < 6 && !g.deathSummary; round++) {
    life.ap = 3; life.health = Math.max(life.health, 60);
    call('focus', () => A.setFocus(g, rr.pick(['balanced', 'study', 'train', 'magic', 'work', 'social', 'rest', 'adventure'] as const)));
    call('lifestyle', () => A.setLifestyle(g, rr.int(0, 3)));
    call('housing', () => A.setHousing(g, rr.pick(['family', 'room', 'rented', 'owned'] as const)));
    for (const i of ITEMS) { call('buy', () => A.buyItem(g, i.id)); call('equip', () => A.equipItem(g, i.id, true)); call('use', () => A.useItem(g, r, i.id)); }
    for (const rec of RECIPES) call('craft', () => A.craft(g, r, rec.id));
    for (const t of PROPERTY_TYPES) call('prop', () => A.buyProp(g, t.kind));
    for (const pr of [...life.property].slice(0, 1)) call('sellprop', () => A.sellProp(g, pr.id));
    call('trade', () => A.tradeVenture(g, r, 5000));
    call('rest', () => A.restAction(g)); call('work', () => A.workExtra(g, r));
    for (const w of ['body', 'mind', 'combat'] as const) call('train', () => A.trainAction(g, r, w));
    for (const c of CAREER_LIST) call('career', () => A.doApplyCareer(g, r, c.id));
    call('quit', () => A.quitCareer(g));
    for (const e of EDU_IDS) call('enroll', () => A.doEnroll(g, e));
    call('dropout', () => A.doDropOut(g));
    for (const s of SPELLS.slice(0, 40)) { call('learn', () => A.doLearnSpell(g, r, s.id)); call('practice', () => A.doPractice(g, r, s.id)); }
    for (const s of SCHOOLS) call('study', () => A.doStudySchool(g, r, s));
    call('forbidden', () => A.doForbidden(g, r));
    for (const rel of [...life.relations]) for (const k of ['time', 'gift', 'confide', 'help', 'apologize', 'lesson', 'court'] as const) call('social:' + k, () => A.social(g, r, rel.npcId, k));
    for (const rel of [...life.relations]) call('propose', () => A.propose(g, r, rel.npcId));
    for (let i = 0; i < 3; i++) call('meet', () => A.meetNew(g, r));
    call('guild', () => A.joinGuild(g));
    for (const a of ['careful', 'bold', 'stealth'] as const) { life.ap = 3; life.expedition = -1; call('expedition', () => A.expedition(g, r, { approach: a, featureId: rr.int(0, g.world.features.length - 1) })); }
    call('relocate', () => A.relocate(g, r, rr.int(0, g.world.kingdoms.length - 1)));
    ok(Number.isFinite(life.copper) && Number.isFinite(life.health), 'finite vitals');
    ok(Object.values(me(g).attrs).every((v) => v >= 0 && v <= 100), 'attrs in range');
    ok(Object.values(life.skills).every((v) => v >= 0 && v <= 100), 'skills in range');
    ok(life.inventory.every((s) => s.qty > 0), 'positive quantities');
    if (g.pending) g.pending = null;
    checkFatal(g, r);
    if (g.deathSummary) break;
    advanceYears(g, 1);
  }
}
console.log(`actions called ${calls}, succeeded ${okCalls}, failures ${fails}`);
ok(okCalls > 500, 'many actions succeed');
process.exit(fails ? 1 : 0);
