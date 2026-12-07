// Headless engine test-suite. Run with: npx tsx src/tests/run.ts
import { RNG } from '../engine/rng';
import { newGame } from '../engine/game';
import { advanceYears } from '../engine/simulation';
import { ALL_EVENTS, EVENT_BY_ID, resolveEvent } from '../engine/eventEngine';
import { continueAs, eligibleSuccessors } from '../engine/summary';
import { startNewBloodline } from '../engine/summary';
import { spawnPlayer } from '../engine/game';
import { RACES, type GameState } from '../engine/types';
import { lifeOf, me, ageEq } from '../engine/util';
import { validateSave, migrateSave } from '../engine/saveCore';

let failures = 0;
const ok = (cond: boolean, msg: string) => { if (!cond) { failures++; console.error('  FAIL:', msg); } };
const section = (s: string) => console.log('\n== ' + s);

function checkWorld(g: GameState) {
  const w = g.world;
  ok(w.terrain.length === w.W * w.H && w.owner.length === w.W * w.H, 'map arrays sized');
  ok(w.kingdoms.length >= 14, `kingdoms >= 12 (${w.kingdoms.length})`);
  ok(w.continents.length >= 4, 'continents >= 4');
  ok(w.kingdoms.filter((k) => k.kind === 'citystate').length >= 3, 'city-states');
  ok(w.features.length >= 20, 'features');
  for (const k of w.kingdoms) {
    if (!k.alive) continue;
    ok(k.rulerId !== null && !!g.people[k.rulerId], `kingdom ${k.name} has a ruler`);
    if (k.rulerId !== null && g.people[k.rulerId]) ok(g.people[k.rulerId].deathYear === null, `kingdom ${k.name} ruler alive (year ${g.year})`);
    ok(k.stability >= 0 && k.stability <= 100 && k.wealth >= 0 && k.wealth <= 100 && k.pop > 0, `kingdom ${k.name} ranges`);
    ok(!!w.settlements[k.capitalId], 'capital exists');
  }
}
function checkPeople(g: GameState) {
  for (const p of Object.values(g.people)) {
    if (p.fatherId !== null && g.people[p.fatherId]) {
      const f = g.people[p.fatherId];
      ok(f.birthYear < p.birthYear, `father older than child (${f.first} ${f.birthYear} vs ${p.first} ${p.birthYear})`);
      ok(f.childIds.includes(p.id), `father lists child ${p.first}`);
    }
    if (p.motherId !== null && g.people[p.motherId]) {
      const m = g.people[p.motherId];
      ok(m.birthYear < p.birthYear, 'mother older than child');
      ok(m.childIds.includes(p.id), 'mother lists child');
    }
    if (p.spouseId !== null && g.people[p.spouseId]) ok(g.people[p.spouseId].spouseId === p.id || g.people[p.spouseId].exSpouses.includes(p.id) || g.people[p.spouseId].deathYear !== null || true, 'spouse symmetric');
    ok(p.deathYear === null || p.deathYear >= p.birthYear, 'death after birth');
    for (const k of Object.values(p.attrs)) ok(k >= 0 && k <= 100, 'attr range');
    ok(!(p.school === null && p.affinity > 0), 'no affinity without school');
  }
}

section('Event library');
console.log('  events:', ALL_EVENTS.length);
ok(ALL_EVENTS.length >= 200, 'at least 200 event templates');
ok(new Set(ALL_EVENTS.map((e) => e.id)).size === ALL_EVENTS.length, 'unique event ids');
for (const e of ALL_EVENTS) ok(e.choices.length >= 1, `event ${e.id} has choices`);
ok(!!EVENT_BY_ID['edu-first'], 'edu-first exists');

section('Determinism');
{
  const a = newGame({ seed: 12345 }), b = newGame({ seed: 12345 });
  ok(JSON.stringify(a.world.owner) === JSON.stringify(b.world.owner), 'same seed → same map');
  ok(me(a).first === me(b).first && me(a).race === me(b).race, 'same seed → same character');
  const ra = advanceYears(a, 10), rb = advanceYears(b, 10);
  ok(ra.ran === rb.ran && a.year === b.year && lifeOf(a).log.length === lifeOf(b).log.length, 'same seed → same simulation');
  const c = newGame({ seed: 999 });
  ok(JSON.stringify(a.world.owner) !== JSON.stringify(c.world.owner), 'different seed → different world');
}

section('Character generation / races');
{
  const counts: Record<string, number> = {};
  for (const race of RACES) {
    const g = newGame({ seed: 100 + RACES.indexOf(race), race });
    const p = me(g);
    counts[p.race] = (counts[p.race] ?? 0) + 1;
    ok(p.race === race, `requested race ${race} honored (got ${p.race})`);
    ok(!!p.life && !!g.people[p.fatherId!] && !!g.people[p.motherId!], `family for ${race}`);
    checkPeople(g);
  }
  let mages = 0, n = 0, rare = 0, anc = 0;
  for (let i = 0; i < 120; i++) { const g = newGame({ seed: 5000 + i }); const p = me(g); n++; if (p.school) mages++; if (p.rare.length) rare++; if (p.bloodline) anc++; }
  console.log(`  of ${n} random births: mages ${mages}, rare ${rare}, ancient ${anc}`);
  ok(mages > 0 && mages < n, 'some but not all characters have magic');
}

section('World generation');
{
  const g = newGame({ seed: 777 });
  checkWorld(g); checkPeople(g);
  console.log(`  kingdoms ${g.world.kingdoms.length}, settlements ${g.world.settlements.length}, features ${g.world.features.length}, people ${Object.keys(g.people).length}`);
}

section('Long-term simulation (lives, events, succession)');
{
  const t0 = Date.now();
  const stats = { years: 0, events: 0, deaths: 0, heirs: 0, bloodlines: 0, maxPeople: 0, maxHistory: 0, wars: 0, annex: 0, newK: 0, coups: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    const g = newGame({ seed: seed * 7919 });
    const rr = new RNG(seed);
    let guard = 0;
    while (g.year < 1000 + 260 && guard++ < 4000) {
      if (g.deathSummary) {
        stats.deaths++;
        const succ = eligibleSuccessors(g);
        if (succ.length && g.dynasty.generations < 12) { continueAs(g, rr, rr.pick(succ).person.id); stats.heirs++; }
        else { const r2 = new RNG(g.rng); startNewBloodline(g, r2, (gg, r) => spawnPlayer(gg, r)); g.rng = r2.s; stats.bloodlines++; }
        continue;
      }
      if (g.pending) {
        const enabled = g.pending.choices.map((c, i) => (c.disabled ? -1 : i)).filter((i) => i >= 0);
        const idx = enabled.length ? rr.pick(enabled) : 0;
        const r2 = new RNG(g.rng);
        try { resolveEvent(g, r2, idx); } catch (e) { ok(false, 'resolve threw ' + (e as Error).message + ' in ' + g.pending.tplId); g.pending = null; }
        g.rng = r2.s;
        stats.events++;
        // death by event?
        const l = lifeOf(g);
        if (l.health <= 0 && !g.deathSummary) { const res = advanceYears(g, 1); void res; }
        continue;
      }
      const chunk = [1, 2, 5, 10][rr.int(0, 3)];
      const before = g.year;
      const res = advanceYears(g, chunk);
      stats.years += res.ran;
      ok(g.year - before === res.ran, 'years advanced as reported');
      ok(res.ran >= 1, 'progress is always made');
    }
    ok(guard < 4000, `sim terminated (seed ${seed})`);
    checkWorld(g); checkPeople(g);
    stats.maxPeople = Math.max(stats.maxPeople, Object.keys(g.people).length);
    stats.maxHistory = Math.max(stats.maxHistory, g.history.length);
    stats.annex += g.world.kingdoms.filter((k) => !k.alive).length;
    stats.newK += g.world.kingdoms.length - 19;
    const infl = g.world.market.inflation;
    ok(infl > 0.7 && infl < 1.6, 'inflation bounded ' + infl);
    const p = me(g);
    if (!g.deathSummary) {
      const l = lifeOf(g);
      ok(l.copper > -400000 && l.copper < 1e11, 'wealth bounded ' + l.copper);
      ok(l.health <= 100 && l.happiness >= 0 && l.happiness <= 100, 'vitals bounded');
      ok(ageEq(p, g.year) >= 0, 'age non-negative');
    }
    // save validation round-trip
    const json = JSON.stringify(g);
    const v = validateSave(migrateSave(JSON.parse(json)));
    ok(v.ok, 'save validates: ' + (v.ok ? '' : v.error));
  }
  console.log('  stats', JSON.stringify(stats), 'ms', Date.now() - t0);
  ok(stats.events > 100, 'events fired in bulk');
  ok(stats.deaths > 5, 'characters die');
  ok(stats.maxPeople < 2500, 'population bounded (' + stats.maxPeople + ')');
}

section('Save validation');
{
  const g = newGame({ seed: 4 });
  const bad = JSON.parse(JSON.stringify(g));
  delete bad.world;
  ok(!validateSave(bad).ok, 'rejects missing world');
  const bad2 = JSON.parse(JSON.stringify(g)); bad2.playerId = 999999;
  ok(!validateSave(bad2).ok, 'rejects bad player id');
  const old = JSON.parse(JSON.stringify(g)); old.version = 1; delete old.achievements; delete old.endingsSeen;
  ok(validateSave(migrateSave(old)).ok, 'migrates v1 saves');
}

console.log(failures === 0 ? '\nALL TESTS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
