// AdventureEngine: exploration, quests, monsters, ruins and treasure.
import { ITEM_BY_ID } from '../data/items';
import { ANCIENT_CIVS, MONSTERS, type MonsterDef } from '../data/lore';
import { SPELL_BY_ID } from '../data/magic';
import type { Feature, GameState, Life, Person, Quest } from './types';
import { addHistory } from './history';
import { addItem, countItem, equipTotals, removeItem } from './inventory';
import { magicPower } from './magic';
import { clamp, type RNG } from './rng';
import { ageEq, fullName, gold, logLife } from './util';

export function combatPower(p: Person, life: Life): number {
  const eq = equipTotals(life);
  const combatSpells = Object.keys(life.magic.spells).filter((id) => SPELL_BY_ID[id]?.kind === 'combat').length;
  const base = life.skills.combat * 0.45 + (p.attrs.strength + (eq.attrs.strength ?? 0)) * 0.22 + p.attrs.agility * 0.15 + p.attrs.discipline * 0.05 + eq.power * 1.6 + eq.defense * 1.2 + magicPower(p, life) * 0.35 + combatSpells * 2.5 + life.skills.command * 0.05;
  const traitB = (p.traits.includes('brave') ? 3 : 0) + (p.traits.includes('disciplined') ? 2 : 0);
  const hp = 0.55 + life.health / 220;
  return Math.round((base + traitB) * hp);
}
export function survivalPower(p: Person, life: Life): number {
  return Math.round(life.skills.survival * 0.5 + p.attrs.agility * 0.2 + life.skills.combat * 0.2 + p.attrs.wisdom * 0.15 + p.attrs.luck * 0.1 + life.skills.stealth * 0.1);
}
export function scholarPower(p: Person, life: Life): number {
  return Math.round(life.skills.scholarship * 0.45 + p.attrs.intelligence * 0.3 + life.skills.arcana * 0.2 + p.attrs.wisdom * 0.1 + (p.traits.includes('curious') ? 4 : 0));
}

export function terrainAt(g: GameState, f: Feature) { return g.world.terrain[f.y * g.world.W + f.x]; }

export function pickMonster(_g: GameState, r: RNG, terrain: number, maxPower: number): MonsterDef {
  const pool = MONSTERS.filter((m) => m.power <= maxPower);
  const rw = { common: 5, uncommon: 3, rare: 1.2, legendary: 0.35 };
  return r.weighted(pool.length ? pool : MONSTERS.slice(0, 5), (m) => rw[m.rarity] * (m.habitat.includes(terrain) ? 4 : 1)) ?? MONSTERS[3];
}

export function guildRank(life: Life) { return life.guild?.rank ?? -1; }

export function refreshBoard(g: GameState, r: RNG, p: Person, life: Life) {
  if (life.boardYear === g.year) return;
  life.boardYear = g.year;
  life.quests = life.quests.filter((q) => q.expires >= g.year);
  const cap = 2 + Math.max(0, guildRank(life) + 1);
  const feats = g.world.features;
  const board: Quest[] = [];
  const settlement = g.world.settlements[p.settlementId];
  for (let i = 0; i < 4; i++) {
    const kind = r.pick(['hunt', 'hunt', 'relic', 'explore', 'escort', 'scholar'] as const);
    const diff = r.int(1, cap);
    const f = r.pick(feats);
    const mon = pickMonster(g, r, g.world.terrain[f.y * g.world.W + f.x], Math.min(10, diff * 2 + 1));
    const reward = Math.round(gold(1) * diff * diff * r.float(0.5, 1.2) + gold(1) * 0.3);
    const titles: Record<Quest['kind'], string> = {
      hunt: `Slay the ${mon.name}`, relic: `Recover a relic from ${f.name}`, explore: `Chart the approach to ${f.name}`, escort: `Escort a caravan past ${f.name}`, scholar: `Survey inscriptions at ${f.name}`,
    };
    board.push({ id: `q${g.year}-${i}`, kind, title: titles[kind], desc: `Posted at ${settlement?.name ?? 'the guildhall'}. Difficulty ${diff}/5. ${kind === 'hunt' ? mon.lore : f.desc}`, monsterId: kind === 'hunt' || kind === 'relic' ? mon.id : undefined, featureId: f.id, difficulty: diff, reward, rep: diff * 2, giver: r.pick(['a village elder', 'the guildmaster', 'a merchant house', 'a local baron', 'a scholar', 'a temple']), expires: g.year + 1 });
  }
  life.board = board;
}

export interface ExpeditionResult { title: string; text: string; deltas: string[]; outcome: 'triumph' | 'success' | 'setback' | 'disaster'; died?: boolean }

export function runExpedition(g: GameState, r: RNG, p: Person, life: Life, opts: { featureId?: number; questId?: string; approach: 'careful' | 'bold' | 'stealth' }): ExpeditionResult {
  const quest = opts.questId ? life.board.find((q) => q.id === opts.questId) : undefined;
  const fid = quest?.featureId ?? opts.featureId;
  const feature = fid !== undefined ? g.world.features[fid] : r.pick(g.world.features);
  const terrain = terrainAt(g, feature);
  const diff = quest ? quest.difficulty : feature.danger;
  const monster = quest?.monsterId ? MONSTERS.find((m) => m.id === quest.monsterId)! : pickMonster(g, r, terrain, diff * 2 + 1);
  const kind = quest?.kind ?? 'relic';
  const D = (kind === 'explore' || kind === 'escort' || kind === 'scholar' ? diff * 11 : monster.power * 7 + diff * 4) + 12;
  let P = kind === 'explore' || kind === 'escort' ? survivalPower(p, life) : kind === 'scholar' ? scholarPower(p, life) : combatPower(p, life);
  if (opts.approach === 'bold') P += 5; else if (opts.approach === 'careful') P -= 2;
  if (opts.approach === 'stealth') P = P * 0.6 + life.skills.stealth * 0.5 + p.attrs.agility * 0.2;
  if (life.encountered.includes(monster.id)) P += 4; // familiarity
  const prep = countItem(life, 'healing-potion') + countItem(life, 'greater-healing') * 2;
  P += Math.min(6, prep * 1.5);
  const roll = P + r.gauss(0, 12) + (p.attrs.luck - 50) / 6 + (opts.approach === 'bold' ? r.gauss(0, 6) : 0);
  const margin = roll - D;
  const outcome: ExpeditionResult['outcome'] = margin > 14 ? 'triumph' : margin > -2 ? 'success' : margin > -20 ? 'setback' : 'disaster';
  const deltas: string[] = [];
  life.ap--; life.expedition = g.year; life.expeditions++;
  life.discovered.includes(feature.id) || life.discovered.push(feature.id);
  feature.explored++;
  if (!life.encountered.includes(monster.id) && (kind === 'hunt' || kind === 'relic' || kind === 'explore')) life.encountered.push(monster.id);
  const hurt = { triumph: r.int(2, 8), success: r.int(7, 18), setback: r.int(18, 34), disaster: r.int(35, 62) }[outcome] * (opts.approach === 'careful' ? 0.75 : opts.approach === 'bold' ? 1.15 : 0.85) * (1 - equipTotals(life).defense / 60);
  life.health = life.health - Math.round(hurt);
  deltas.push(`-${Math.round(hurt)} Health`);
  // potions used automatically
  while (life.health < 40 && (countItem(life, 'greater-healing') || countItem(life, 'healing-potion'))) {
    const id = countItem(life, 'greater-healing') ? 'greater-healing' : 'healing-potion';
    removeItem(life, id, 1);
    life.health += ITEM_BY_ID[id].use?.health ?? 20;
    deltas.push(`Used a ${ITEM_BY_ID[id].name}`);
  }
  life.health = Math.min(100, life.health);
  let text = '';
  const where = `${feature.name}`;
  if (outcome === 'disaster') {
    text = `The expedition to ${where} went terribly wrong. ${monster.name} overwhelmed your party and you barely escaped${life.health <= 0 ? '… or did you?' : ' with your life.'}`;
    if (life.health <= 0) life.health = r.chance(0.55) ? 1 : 0;
    life.happiness = clamp(life.happiness - 8); deltas.push('-8 Happiness');
    life.copper -= Math.min(life.copper, gold(0.2)); // lost gear
  } else if (outcome === 'setback') {
    text = `You reached ${where} but ${monster.name} drove you back. You salvaged a little and learned a hard lesson.`;
    life.skills.survival = clamp(life.skills.survival + 1.5); deltas.push('+1.5 Survival');
    const coin = Math.round(D * r.int(8, 25)); life.copper += coin; deltas.push(`+${coin}c`);
  } else {
    const mult = outcome === 'triumph' ? 1.6 : 1;
    const coin = Math.round(D * r.int(40, 110) * mult * (quest ? 0.6 : 1));
    life.copper += coin; deltas.push(`+${coin / 100}s found`);
    const fameGain = (kind === 'hunt' ? monster.power * 0.8 : diff) * mult * (feature.kind === 'danger' ? 1.4 : 1);
    life.fame = clamp(life.fame + fameGain); deltas.push(`+${fameGain.toFixed(1)} Fame`);
    life.skills.combat = clamp(life.skills.combat + r.float(0.8, 2.4) * mult); life.skills.survival = clamp(life.skills.survival + r.float(1, 2.5));
    if (kind === 'hunt' || kind === 'relic') { life.kills++; life.flags['slain_' + monster.id] = (life.flags['slain_' + monster.id] ?? 0) + 1; if (monster.type === 'Dragon') life.flags.dragonSlain = 1; }
    text = kind === 'hunt'
      ? `${outcome === 'triumph' ? 'With masterful skill' : 'After a hard fight'}, you defeated the ${monster.name} near ${where}.`
      : kind === 'scholar' ? `You spent weeks copying and decoding inscriptions at ${where}, and your findings were prized.`
      : kind === 'escort' || kind === 'explore' ? `You guided your charges safely around the perils of ${where}.`
      : `You delved into ${where}, bested its guardian (${monster.name}) and carried out relics.`;
    // drops & discoveries
    if ((kind === 'hunt' || kind === 'relic') && r.chance(0.5)) { addItem(life, monster.drop); deltas.push(`Found ${ITEM_BY_ID[monster.drop].name}`); }
    if (feature.kind === 'ruin' || feature.kind === 'underground') {
      const civ = ANCIENT_CIVS.find((c) => c.id === feature.civ);
      if (civ && !life.flags['civ_' + civ.id]) {
        life.flags['civ_' + civ.id] = 1;
        life.skills.scholarship = clamp(life.skills.scholarship + 3);
        logLife(life, g.year, `You uncovered evidence of ${civ.name} in ${where}.`, 'adventure', 3);
        deltas.push(`Learned the secrets of ${civ.name}`);
        life.feats.push(`Discovered traces of ${civ.name}`);
        addHistory(g, g.year, `${fullName(p)} uncovered remains of ${civ.name} at ${where}.`, 'discovery', 3, feature.kingdomId >= 0 ? feature.kingdomId : undefined, true);
      }
    }
    const treasureChance = (0.08 + diff * 0.03) * (outcome === 'triumph' ? 1.7 : 1) * (1 + (p.attrs.luck - 50) / 200);
    if (r.chance(treasureChance)) {
      const pool = Object.values(ITEM_BY_ID).filter((i) => (i.cat === 'artifact' || i.cat === 'collectible' || i.rarity === 'rare') && i.id !== 'forbidden-codex' || (i.rarity === 'uncommon' && i.cat !== 'quest'));
      const loot = r.weighted(pool, (i) => ({ common: 4, uncommon: 3, rare: 1.2, legendary: Math.max(0, (diff - 3) * 0.25) }[i.rarity]));
      if (loot) { addItem(life, loot.id); deltas.push(`Treasure: ${loot.name}`); logLife(life, g.year, `You discovered ${loot.name} at ${where}.`, 'adventure', loot.rarity === 'legendary' ? 4 : 3); if (loot.rarity === 'legendary') life.feats.push(`Claimed ${loot.name}`); }
    }
    if (r.chance(0.07 * diff) && feature.kind !== 'island') {
      const hidden = g.world.features.filter((f) => !life.discovered.includes(f.id));
      if (hidden.length) { const h = r.pick(hidden); life.discovered.push(h.id); deltas.push(`Discovered a hidden location: ${h.name}`); logLife(life, g.year, `You learned of a hidden place: ${h.name}.`, 'adventure', 2); }
    }
  }
  if (quest) {
    life.quests = life.quests.filter((q) => q.id !== quest.id);
    life.board = life.board.filter((q) => q.id !== quest.id);
    if (outcome === 'triumph' || outcome === 'success') {
      life.copper += quest.reward; life.reputation = clamp(life.reputation + quest.rep, -100, 100);
      life.flags.questsDone = (life.flags.questsDone ?? 0) + 1;
      deltas.push(`Quest reward: ${quest.reward / 100}s`);
      if (life.guild) { const newRank = Math.min(4, Math.floor(life.flags.questsDone / 3)); if (newRank > life.guild.rank) { life.guild.rank = newRank; deltas.push(`Guild rank increased to ${newRank + 1}`); } }
    } else deltas.push('Quest failed.');
  }
  logLife(life, g.year, `Expedition to ${where}: ${outcome}.`, 'adventure', outcome === 'triumph' ? 3 : 2);
  if (ageEq(p, g.year) < 14) deltas.push('(Dangerously young!)');
  return { title: `${feature.name}: ${outcome.charAt(0).toUpperCase() + outcome.slice(1)}`, text, deltas, outcome };
}
