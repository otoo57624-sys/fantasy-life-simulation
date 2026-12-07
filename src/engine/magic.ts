// MagicEngine: mana, mastery, spells, rare abilities, forbidden knowledge.
import { SCHOOL_DEFS, SPELLS, SPELL_BY_ID } from '../data/magic';
import { SCHOOLS, type GameState, type Life, type Person, type SchoolId } from './types';
import { equipTotals, rareBonus } from './inventory';
import { clamp, type RNG } from './rng';
import { ageEq, logLife } from './util';

export function maxMana(p: Person, life: Life): number {
  if (!p.school || !life.magic.awakened) return 0;
  const total = SCHOOLS.reduce((a, s) => a + life.magic.mastery[s], 0);
  return Math.round(10 + p.affinity * 0.6 + p.attrs.magicPotential * 0.4 + total / 6 + rareBonus(life).mana + equipTotals(life).mana + life.magic.forbidden * 0.3);
}
/** 0–100ish overall magical power used for skill checks. */
export function magicPower(p: Person, life: Life): number {
  if (!p.school || !life.magic.awakened) return 0;
  const spellCount = Object.keys(life.magic.spells).length;
  return Math.round(clamp(p.affinity * 0.3 + life.magic.control * 0.25 + life.magic.mastery[p.school] * 0.25 + spellCount * 1.5 + rareBonus(life).power + life.magic.forbidden * 0.15 + p.attrs.magicPotential * 0.1, 0, 130));
}
export function canCastMagic(p: Person) { return !!p.school && p.affinity > 0; }
export function schoolEfficiency(p: Person, s: SchoolId): number {
  if (!p.school) return 0;
  if (s === p.school) return 1;
  if (p.rare.includes('spellweaver')) return 0.6;
  return SCHOOL_DEFS[p.school].opposite === s ? 0.15 : 0.35;
}
export function awaken(g: GameState, p: Person, life: Life) {
  if (!p.school || life.magic.awakened) return;
  life.magic.awakened = true;
  life.mana = maxMana(p, life);
  life.magic.control = Math.max(life.magic.control, Math.round(p.affinity * 0.12));
  life.magic.mastery[p.school] = Math.max(life.magic.mastery[p.school], 6);
  logLife(life, g.year, `Your ${SCHOOL_DEFS[p.school].name} affinity awakened.`, 'magic', 4);
  life.feats.push(`Awakened to ${SCHOOL_DEFS[p.school].name} magic`);
}

export function learnableSpells(p: Person, life: Life) {
  return SPELLS.filter((s) => (s.school === p.school || schoolEfficiency(p, s.school) >= 0.35) && life.magic.mastery[s.school] > 0 || s.id in life.magic.spells);
}
export function spellCost(tier: number, hasInstitution: boolean): number {
  return tier * tier * 1800 * (hasInstitution ? 0.4 : 1);
}
export function learnSpell(g: GameState, r: RNG, p: Person, life: Life, id: string): { ok: boolean; msg: string } {
  const s = SPELL_BY_ID[id];
  if (!s) return { ok: false, msg: 'Unknown spell.' };
  if (!life.magic.awakened) return { ok: false, msg: 'Your magic has not awakened.' };
  if (id in life.magic.spells) return { ok: false, msg: 'Already known.' };
  if (life.ap < 1) return { ok: false, msg: 'No actions remaining this year.' };
  if (life.magic.mastery[s.school] < s.need) return { ok: false, msg: `Requires ${SCHOOL_DEFS[s.school].name} mastery ${s.need}.` };
  if (s.tier >= 4 && life.magic.control < 30 + s.tier * 6) return { ok: false, msg: `Requires Magical Control ${30 + s.tier * 6}.` };
  const cost = spellCost(s.tier, !!life.magic.institution);
  if (life.copper < cost) return { ok: false, msg: 'You cannot afford a tutor/materials.' };
  life.copper -= cost;
  life.ap--;
  const chance = clamp(0.5 + (life.magic.control + p.attrs.intelligence) / 250 + schoolEfficiency(p, s.school) * 0.2 - s.tier * 0.05, 0.25, 0.95);
  if (!r.chance(chance)) { life.magic.mastery[s.school] = clamp(life.magic.mastery[s.school] + 1); return { ok: false, msg: `You failed to grasp ${s.name} this season, but learned from the attempt.` }; }
  life.magic.spells[id] = 5;
  logLife(life, g.year, `You learned the spell ${s.name}.`, 'magic', s.tier >= 4 ? 3 : 2);
  if (s.tier === 5) life.feats.push(`Mastered the legendary spell ${s.name}`);
  return { ok: true, msg: `You learned ${s.name}.` };
}
export function practiceSpell(g: GameState, r: RNG, _p: Person, life: Life, id: string): { ok: boolean; msg: string } {
  const s = SPELL_BY_ID[id];
  if (!s || !(id in life.magic.spells)) return { ok: false, msg: 'You do not know that spell.' };
  if (life.ap < 1) return { ok: false, msg: 'No actions remaining this year.' };
  const cost = s.mana;
  if (life.mana < cost) return { ok: false, msg: 'Not enough mana.' };
  life.mana -= cost; life.ap--;
  const gain = r.float(6, 12) * (1 - life.magic.spells[id] / 130);
  life.magic.spells[id] = clamp(life.magic.spells[id] + gain);
  life.magic.control = clamp(life.magic.control + r.float(0.4, 1.2));
  life.magic.mastery[s.school] = clamp(life.magic.mastery[s.school] + 0.8);
  void g;
  return { ok: true, msg: `You practiced ${s.name} (+${gain.toFixed(1)} mastery).` };
}
export function studySchool(g: GameState, r: RNG, p: Person, life: Life, school: SchoolId): { ok: boolean; msg: string } {
  if (!life.magic.awakened) return { ok: false, msg: 'Your magic has not awakened.' };
  if (life.ap < 1) return { ok: false, msg: 'No actions remaining this year.' };
  const eff = schoolEfficiency(p, school);
  life.ap--;
  const gain = r.float(5, 9) * eff * (0.7 + p.attrs.intelligence / 150) * (life.magic.institution ? 1.3 : 1) * (1 - life.magic.mastery[school] / 140);
  life.magic.mastery[school] = clamp(life.magic.mastery[school] + gain);
  life.magic.control = clamp(life.magic.control + r.float(0.6, 1.6));
  life.skills.arcana = clamp(life.skills.arcana + r.float(0.8, 1.8));
  void g;
  return { ok: true, msg: `You studied ${SCHOOL_DEFS[school].name} (+${gain.toFixed(1)} mastery).` };
}
export function studyForbidden(g: GameState, r: RNG, p: Person, life: Life): { ok: boolean; msg: string } {
  if (!life.magic.awakened) return { ok: false, msg: 'Only awakened mages can survive such study.' };
  if (life.ap < 1) return { ok: false, msg: 'No actions remaining this year.' };
  life.ap--;
  const resist = p.rare.includes('deathless') || life.magic.rare.includes('deathless') ? 0.6 : 1;
  const gain = r.int(7, 13);
  life.magic.forbidden = clamp(life.magic.forbidden + gain);
  life.magic.corruption = clamp(life.magic.corruption + Math.round(r.int(3, 9) * resist));
  life.infamy = clamp(life.infamy + 2);
  life.magic.mastery[p.school!] = clamp(life.magic.mastery[p.school!] + 3);
  life.health = clamp(life.health - r.int(1, 6));
  if (life.magic.corruption > 45 && !p.traits.includes('ruthless') && r.chance(0.3)) { p.traits = [...p.traits.filter((t) => t !== 'kind' && t !== 'compassionate'), 'ruthless' as const].slice(-3); logLife(life, g.year, 'The forbidden whispers hardened your heart.', 'magic', 3); }
  logLife(life, g.year, 'You pored over forbidden texts at night, and something looked back.', 'magic', 2);
  if (life.magic.forbidden >= 60) life.feats.push('Delved deep into forbidden knowledge');
  return { ok: true, msg: `Forbidden knowledge +${gain}. Corruption rises.` };
}

export function yearlyMagic(g: GameState, r: RNG, p: Person, life: Life) {
  const eq = ageEq(p, g.year);
  if (!p.school) return;
  if (!life.magic.awakened && eq >= 10 && eq < 18 && p.affinity > 0 && !life.flags.awakenReady && r.chance(0.18 + (p.affinity / 400))) life.flags.awakenReady = 1;
  if (!life.magic.awakened && eq >= 18) { awaken(g, p, life); life.flags.awakenReady = 0; }
  if (!life.magic.awakened) return;
  const f = life.focus === 'magic' ? 1.8 : life.focus === 'rest' ? 0.5 : 1;
  const edu = life.edu.path === 'magic' ? 1.2 : 1;
  life.magic.mastery[p.school] = clamp(life.magic.mastery[p.school] + r.float(0.4, 1.8) * f * edu * (1 - life.magic.mastery[p.school] / 150) * (p.affinity / 70));
  life.magic.control = clamp(life.magic.control + r.float(0.2, 1.1) * f);
  life.skills.arcana = clamp(life.skills.arcana + r.float(0.2, 1.2) * f);
  for (const id of Object.keys(life.magic.spells)) if (f > 1) life.magic.spells[id] = clamp(life.magic.spells[id] + r.float(0.5, 2.5));
  // corruption slowly rots health & minds
  if (life.magic.corruption > 20) { life.health = clamp(life.health - life.magic.corruption / 40); life.magic.corruption = clamp(life.magic.corruption - (life.magic.rare.includes('deathless') ? 1.5 : 0.4)); }
  if (eq > 70) life.magic.mastery[p.school] = clamp(life.magic.mastery[p.school] - 0.3);
  life.mana = maxMana(p, life);
  // rare ability revealed late in life for strong ancient bloodlines
  if (p.bloodline && !life.magic.rare.includes('echo') && life.magic.mastery[p.school] > 55 && r.chance(0.08)) {
    life.magic.rare.push('echo'); p.rare = [...p.rare, 'echo'];
    logLife(life, g.year, `Memories of ${p.bloodline} surged through you — an Echo of the Ancients awoke.`, 'magic', 4);
    life.feats.push('Awakened an ancient bloodline ability');
  }
}
