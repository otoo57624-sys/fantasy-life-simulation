// CareerEngine & education: requirements, hiring, progression, schooling.
import { CAREERS, EDUCATION, xpNeed } from '../data/careers';
import { INSTITUTIONS } from '../data/magic';
import { ATTRS, type CareerId, type EduId, type GameState, type Life, type Person } from './types';
import { classRank } from './character';
import { effAttr, effSkill } from './inventory';
import { clamp, type RNG } from './rng';
import { ageEq, kingdomOf, logLife, settlementOf } from './util';

export function peakLevel(life: Life, id: CareerId): number {
  return life.careerLog.filter((c) => c.career === id).reduce((m, c) => Math.max(m, c.peak), -1);
}
const ALT: Partial<Record<CareerId, { id: CareerId; level: number }[]>> = { general: [{ id: 'knight', level: 2 }], advisor: [{ id: 'scholar', level: 3 }] };

export function careerCheck(g: GameState, p: Person, life: Life, id: CareerId): { ok: boolean; missing: string[] } {
  const d = CAREERS[id];
  const miss: string[] = [];
  const eq = ageEq(p, g.year);
  if (d.special === 'ruler') return { ok: false, missing: ['Only by succession, conquest or founding a realm'] };
  if (eq < d.minAge) miss.push(`Age ${d.minAge}+ (equivalent)`);
  if (d.edu && !d.edu.some((e) => life.edu.completed.includes(e))) miss.push(`Schooling: ${d.edu.map((e) => EDUCATION[e].name).join(' / ')}`);
  for (const a of ATTRS) { const v = d.attrs?.[a]; if (v && effAttr(p, life, a) < v) miss.push(`${a} ${v}+ (you: ${Math.round(effAttr(p, life, a))})`); }
  if (d.skill && effSkill(life, d.skill[0]) < d.skill[1]) miss.push(`${d.skill[0]} ${d.skill[1]}+`);
  if (d.minClass !== undefined && classRank(p.cls) < d.minClass) miss.push('Higher social standing');
  if (d.magic && !(p.affinity >= d.magic && life.magic.awakened)) miss.push('Awakened magical affinity ' + d.magic + '+');
  if (d.needCareer) {
    const opts = [...d.needCareer, ...(ALT[id] ?? [])];
    if (!opts.some((o) => peakLevel(life, o.id) >= o.level)) miss.push('Prior career: ' + opts.map((o) => `${CAREERS[o.id].name} (rank ${o.level + 1})`).join(' or '));
  }
  if (d.special === 'legend' && life.fame < 75) miss.push('Fame 75+');
  if (d.special === 'underworld' && !life.flags.underworldContact) miss.push('An underworld contact');
  if (p.careerId === id) miss.push('Already your occupation');
  return { ok: miss.length === 0, missing: miss };
}

export function setCareer(g: GameState, p: Person, life: Life, id: CareerId, level = 0) {
  const last = life.careerLog[life.careerLog.length - 1];
  if (last && last.to === null) last.to = g.year;
  p.careerId = id;
  p.careerLevel = level;
  life.careerXp = 0;
  life.careerYears = 0;
  if (id !== 'none') life.careerLog.push({ career: id, from: g.year, to: null, peak: level });
}

export function applyCareer(g: GameState, r: RNG, p: Person, life: Life, id: CareerId): { ok: boolean; msg: string } {
  const chk = careerCheck(g, p, life, id);
  if (!chk.ok) return { ok: false, msg: 'You do not meet the requirements.' };
  const d = CAREERS[id];
  const chance = clamp(0.55 + life.skills[d.primary] / 220 + life.reputation / 500 + (p.traits.includes('ambitious') ? 0.06 : 0) + (life.edu.completed.length ? 0.08 : 0) + (d.traits.some((t) => p.traits.includes(t)) ? 0.07 : 0), 0.2, 0.95);
  life.ap--;
  if (!r.chance(chance)) { logLife(life, g.year, `Your application to become a ${d.name.toLowerCase()} was turned away.`, 'career'); return { ok: false, msg: `You were not accepted as a ${d.name} this time.` }; }
  setCareer(g, p, life, id, 0);
  logLife(life, g.year, `You began a career as a ${d.levels[0]} (${d.name}).`, 'career', 2);
  return { ok: true, msg: `You are now a ${d.levels[0]}.` };
}

export function careerTitle(p: Person): string {
  const c = CAREERS[p.careerId];
  if (p.title && c.special === 'ruler') return p.title;
  return c.id === 'none' ? 'No occupation' : c.levels[Math.min(p.careerLevel, c.levels.length - 1)];
}

export function yearlyCareer(g: GameState, r: RNG, p: Person, life: Life) {
  const c = CAREERS[p.careerId];
  if (c.id === 'none') return;
  const eq = ageEq(p, g.year);
  life.careerYears++;
  const prim = life.skills[c.primary];
  const focus = life.focus === 'work' ? 1.5 : life.focus === 'rest' ? 0.6 : life.focus === 'balanced' ? 1 : 0.85;
  const student = life.edu.path !== 'none' ? 0.4 : 1;
  let gain = c.xp * (8 + prim / 6 + p.attrs.discipline / 12 + p.attrs.intelligence / 20) * focus * student * r.float(0.8, 1.25);
  if (p.traits.includes('ambitious')) gain *= 1.12;
  if (p.traits.includes('disciplined')) gain *= 1.08;
  if (c.traits.some((t) => p.traits.includes(t))) gain *= 1.06;
  if (p.careerLevel >= c.levels.length - 1) gain = 0;
  life.careerXp += gain;
  life.skills[c.primary] = clamp(life.skills[c.primary] + r.float(0.6, 2.4) * (1 - life.skills[c.primary] / 130) * focus * student);
  life.reputation = clamp(life.reputation + 0.25 + p.careerLevel * 0.2, -100, 100);
  if (life.careerXp >= xpNeed(p.careerLevel) && p.careerLevel < c.levels.length - 1) {
    life.careerXp -= xpNeed(p.careerLevel);
    p.careerLevel++;
    const last = life.careerLog[life.careerLog.length - 1];
    if (last) last.peak = Math.max(last.peak, p.careerLevel);
    life.reputation = clamp(life.reputation + 2 + p.careerLevel, -100, 100);
    if (p.careerLevel >= 3) life.fame = clamp(life.fame + 2 + p.careerLevel);
    logLife(life, g.year, `Promoted to ${c.levels[p.careerLevel]}.`, 'career', p.careerLevel >= 3 ? 3 : 2);
    if (p.careerLevel === c.levels.length - 1) life.feats.push(`Reached the pinnacle: ${c.levels[p.careerLevel]}`);
  }
  if (eq > 68 && !CAREERS[p.careerId].special && r.chance(0.25)) { logLife(life, g.year, `You retired from your work as a ${c.name.toLowerCase()}.`, 'career'); setCareer(g, p, life, 'none'); }
}

// ---------------------------------------------------------------- education
export function eduCheck(g: GameState, p: Person, life: Life, id: EduId): { ok: boolean; msg: string } {
  const d = EDUCATION[id];
  const eq = ageEq(p, g.year);
  if (id === 'none') return { ok: false, msg: 'Not a path.' };
  if (life.edu.path !== 'none') return { ok: false, msg: 'You are already studying.' };
  if (eq < d.minAge || eq > d.maxAge) return { ok: false, msg: `Open to ages ${d.minAge}–${d.maxAge} (equivalent).` };
  if (life.edu.completed.includes(id) && id !== 'independent') return { ok: false, msg: 'Already completed.' };
  const cost = eq < 16 ? 0 : Math.round(d.cost * (classRank(p.cls) >= 6 ? 0.3 : 1) / Math.max(1, d.years));
  if (life.copper < cost) return { ok: false, msg: 'You cannot afford the fees.' };
  const a = (k: (typeof ATTRS)[number]) => effAttr(p, life, k);
  if (id === 'royal' && !(classRank(p.cls) >= 5 || a('intelligence') >= 55)) return { ok: false, msg: 'Requires gentry standing or exceptional intellect.' };
  if (id === 'tutor' && classRank(p.cls) < 4 && life.copper < 40000) return { ok: false, msg: 'A private tutor is beyond your means.' };
  if (id === 'magic' && !(p.affinity >= 20 && life.magic.awakened)) return { ok: false, msg: 'The academy only admits awakened mages with affinity 20+.' };
  if (id === 'magic' && (a('intelligence') + a('magicPotential')) / 2 < 38) return { ok: false, msg: 'You failed the entrance examination.' };
  if (id === 'military' && !(a('strength') >= 30 && a('discipline') >= 30)) return { ok: false, msg: 'Requires Strength 30 and Discipline 30.' };
  return { ok: true, msg: '' };
}
export function enroll(g: GameState, p: Person, life: Life, id: EduId): { ok: boolean; msg: string } {
  const chk = eduCheck(g, p, life, id);
  if (!chk.ok) return chk;
  const d = EDUCATION[id];
  const s = settlementOf(g, p.settlementId);
  const k = kingdomOf(g, p.kingdomId);
  let school = `${s.name} ${d.name}`;
  if (id === 'royal') school = `Royal Academy of ${k.name}`;
  if (id === 'magic') school = (INSTITUTIONS.find((i) => p.school && i.schools.includes(p.school)) ?? INSTITUTIONS[0]).name;
  if (id === 'military') school = `${k.name} War College`;
  life.edu = { path: id, years: 0, completed: life.edu.completed, level: life.edu.level, school };
  if (id === 'magic') life.magic.institution = school;
  logLife(life, g.year, `You enrolled at ${school}.`, 'edu', 2);
  return { ok: true, msg: `Enrolled: ${school}` };
}
export function dropOut(g: GameState, life: Life) {
  if (life.edu.path === 'none') return;
  logLife(life, g.year, `You left ${life.edu.school} without finishing.`, 'edu');
  life.edu = { ...life.edu, path: 'none', years: 0 };
}
export function yearlyEducation(g: GameState, r: RNG, p: Person, life: Life) {
  const eq = ageEq(p, g.year);
  if (life.edu.path === 'none') {
    if (eq >= 7 && eq < 11 && life.edu.completed.length === 0 && !life.flags.eduDeclined && p.cls !== 'outcast' && enroll(g, p, life, 'village').ok) { /* default schooling */ }
    return;
  }
  const d = EDUCATION[life.edu.path];
  const cost = eq < 16 ? 0 : Math.round(d.cost * (classRank(p.cls) >= 6 ? 0.3 : 1) / Math.max(1, d.years));
  if (life.copper < cost) { logLife(life, g.year, `You could not pay the fees at ${life.edu.school} and left.`, 'edu', 2); life.edu.path = 'none'; return; }
  life.copper -= cost;
  life.edu.years++;
  const bonus = (life.focus === 'study' ? 1.5 : life.focus === 'rest' ? 0.7 : 1) * (p.traits.includes('curious') || p.traits.includes('intelligent') ? 1.15 : 1);
  for (const s of d.skills) life.skills[s] = clamp(life.skills[s] + r.float(2, 4.5) * bonus * (1 - life.skills[s] / 150));
  for (const a of d.attrs) if (r.chance(0.5 * bonus)) { p.attrs[a] = clamp(p.attrs[a] + 1); if (p.pot) p.pot[a] = clamp(p.pot[a] + 1); }
  if (d.id === 'magic' && p.school) {
    life.magic.mastery[p.school] = clamp(life.magic.mastery[p.school] + r.float(5, 9) * bonus);
    life.magic.control = clamp(life.magic.control + r.float(2, 5) * bonus);
  }
  if (life.edu.years >= d.years || eq > d.maxAge + 2) {
    life.edu.completed.push(d.id);
    life.edu.level++;
    life.edu.path = 'none';
    life.edu.years = 0;
    life.reputation = clamp(life.reputation + d.rep, -100, 100);
    p.edu = d.id;
    logLife(life, g.year, `You graduated from ${life.edu.school}.`, 'edu', 3);
    if (d.id === 'magic') life.feats.push('Graduated from a magic academy');
    if (d.id === 'royal') life.feats.push('Graduated from a royal academy');
  }
}
