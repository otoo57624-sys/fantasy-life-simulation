// Achievements and life endings.
import { CAREERS } from '../data/careers';
import { SCHOOLS, type GameState } from './types';
import { peakLevel } from './career';
import { livingDescendants } from './family';
import { fullName, lifeOf, me } from './util';

export interface AchDef { id: string; name: string; desc: string; icon: string; check: (g: GameState) => boolean }
const spells = (g: GameState) => Object.keys(lifeOf(g).magic.spells).length;
const topMastery = (g: GameState) => Math.max(...SCHOOLS.map((s) => lifeOf(g).magic.mastery[s]));
const civs = (g: GameState) => Object.keys(lifeOf(g).flags).filter((k) => k.startsWith('civ_')).length;

export const ACHIEVEMENTS: AchDef[] = [
  { id: 'bloodline', name: 'Heir of the Ancients', desc: 'Discover that you carry an ancient bloodline.', icon: '🩸', check: (g) => !!me(g).bloodline && lifeOf(g).magic.awakened },
  { id: 'rare-gift', name: 'Touched by Fate', desc: 'Possess a rare magical ability.', icon: '💫', check: (g) => lifeOf(g).magic.rare.length > 0 },
  { id: 'legend-mage', name: 'Legendary Mage', desc: 'Reach mastery 90 in a school and learn 8 spells.', icon: '🔮', check: (g) => topMastery(g) >= 90 && spells(g) >= 8 },
  { id: 'academy', name: 'Academy Graduate', desc: 'Graduate from a magic academy.', icon: '🎓', check: (g) => lifeOf(g).edu.completed.includes('magic') },
  { id: 'archmage', name: 'Archmage', desc: 'Reach the top rank of the mage career.', icon: '🧙', check: (g) => peakLevel(lifeOf(g), 'mage') >= 4 },
  { id: 'founder', name: 'Founder of Nations', desc: 'Found a kingdom.', icon: '🏰', check: (g) => !!lifeOf(g).flags.foundedKingdom },
  { id: 'royal', name: 'Crowned', desc: 'Become a ruling monarch.', icon: '👑', check: (g) => g.world.kingdoms.some((k) => k.rulerId === g.playerId) },
  { id: 'royal-blood', name: 'Royal Blood', desc: 'Be born into a royal family.', icon: '🦁', check: (g) => me(g).cls === 'royal' },
  { id: 'dynasty', name: 'A Dynasty Takes Root', desc: 'Lead the family through 3 generations with a respected name.', icon: '🌳', check: (g) => g.dynasty.generations >= 3 && g.dynasty.rep >= 15 },
  { id: 'five-gens', name: 'Five Generations', desc: 'Continue the lineage to the fifth generation.', icon: '🕰️', check: (g) => g.dynasty.generations >= 5 },
  { id: 'ancients', name: 'Keeper of Lost Ages', desc: 'Uncover traces of three ancient civilizations.', icon: '🏺', check: (g) => civs(g) >= 3 },
  { id: 'ruin', name: 'Ruin Delver', desc: 'Uncover traces of an ancient civilization.', icon: '🗿', check: (g) => civs(g) >= 1 },
  { id: 'scholar', name: 'Renowned Scholar', desc: 'Reach scholarship 80 or the top scholar rank.', icon: '📚', check: (g) => lifeOf(g).skills.scholarship >= 80 || peakLevel(lifeOf(g), 'scholar') >= 4 },
  { id: 'historymaker', name: 'Historymaker', desc: 'Influence 5 entries in the world\'s timeline.', icon: '📜', check: (g) => g.history.filter((h) => h.player).length >= 5 },
  { id: 'legend', name: 'Living Legend', desc: 'Reach 90 fame.', icon: '🌟', check: (g) => lifeOf(g).fame >= 90 },
  { id: 'hero', name: 'Hero of the Realm', desc: 'Become a Legendary Hero.', icon: '🦸', check: (g) => peakLevel(lifeOf(g), 'hero') >= 0 },
  { id: 'dragon', name: 'Dragon Slayer', desc: 'Defeat a dragon.', icon: '🐉', check: (g) => !!lifeOf(g).flags.dragonSlain },
  { id: 'peace', name: 'Peacemaker', desc: 'Broker peace between kingdoms.', icon: '🕊️', check: (g) => lifeOf(g).feats.some((f) => f.includes('Brokered a peace')) },
  { id: 'champion', name: 'Tournament Champion', desc: 'Win a grand tournament.', icon: '🏆', check: (g) => lifeOf(g).feats.some((f) => f.includes('grand tournament')) },
  { id: 'guildmaster', name: 'Guild Master', desc: 'Become a Guild Master.', icon: '⚒️', check: (g) => peakLevel(lifeOf(g), 'guildMaster') >= 0 },
  { id: 'veteran', name: 'Monster Hunter', desc: 'Defeat 10 monsters.', icon: '⚔️', check: (g) => lifeOf(g).kills >= 10 },
  { id: 'explorer', name: 'Cartographer of Secrets', desc: 'Discover 8 locations.', icon: '🧭', check: (g) => lifeOf(g).discovered.length >= 8 },
  { id: 'rich', name: 'Dragon\'s Hoard', desc: 'Hold 500 gold.', icon: '💰', check: (g) => lifeOf(g).copper >= 5000000 },
  { id: 'family', name: 'A Full House', desc: 'Raise five children.', icon: '🏡', check: (g) => me(g).childIds.length >= 5 },
  { id: 'forbidden', name: 'Whisperer', desc: 'Delve deep into forbidden knowledge.', icon: '🕳️', check: (g) => lifeOf(g).magic.forbidden >= 60 },
  { id: 'old', name: 'Gray Beard', desc: 'Live to 100 (or the equivalent for your race).', icon: '🧓', check: (g) => (g.year - me(g).birthYear) / 1 >= 100 || (me(g).race !== 'human' && (g.year - me(g).birthYear) >= 200) },
  { id: 'mundane-legend', name: 'No Magic Needed', desc: 'Reach 70 fame without any magic.', icon: '🛡️', check: (g) => !me(g).school && lifeOf(g).fame >= 70 },
  { id: 'lifetold', name: 'A Life Remembered', desc: 'Complete a life.', icon: '🪦', check: (g) => g.pastLives.length >= 1 },
];

export function checkAchievements(g: GameState): string[] {
  const fresh: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (g.achievements[a.id] !== undefined) continue;
    let ok = false;
    try { ok = a.check(g); } catch { ok = false; }
    if (ok) { g.achievements[a.id] = g.year; fresh.push(a.id); g.notes.push(`Achievement unlocked: ${a.name}`); }
  }
  return fresh;
}

export interface EndingDef { id: string; name: string; text: string; score: (g: GameState, cause: string) => number }
const tot = (g: GameState) => lifeOf(g).copper + lifeOf(g).property.reduce((a, p) => a + p.value, 0);
export const ENDINGS: EndingDef[] = [
  { id: 'sovereign', name: 'The Crowned Sovereign', text: 'You wore a crown, and the weight of nations shaped your every day. Historians still argue whether your reign was a blessing.', score: (g) => (g.world.kingdoms.some((k) => k.rulerId === g.playerId) ? 90 : lifeOf(g).careerLog.some((c) => CAREERS[c.career].special === 'ruler') ? 60 : 0) },
  { id: 'founder', name: 'Founder of a Realm', text: 'You gathered the scattered and gave them a banner. A new name appears on the maps of Etheria because of you.', score: (g) => (lifeOf(g).flags.foundedKingdom ? 95 : 0) },
  { id: 'archmage', name: 'The Archmage', text: 'You touched the deep currents of the world and bent them to your will. Your name is spoken in hushed tones in academies.', score: (g) => (topMastery(g) >= 80 ? 60 + spells(g) * 3 : 0) },
  { id: 'legend', name: 'The Legendary Hero', text: 'Your deeds were sung in every tavern from Aurelheim to the Shattered Isles. Children play at being you.', score: (g) => (lifeOf(g).fame >= 70 ? 40 + lifeOf(g).fame : 0) },
  { id: 'sage', name: 'The Sage of Ages', text: 'You spent your days among books, maps and ruins, and left the world wiser than you found it.', score: (g) => (lifeOf(g).skills.scholarship >= 60 ? 45 + lifeOf(g).skills.scholarship / 2 : 0) },
  { id: 'tycoon', name: 'The Merchant Prince', text: 'Your ledgers outlived your enemies. Whole districts bear the sign of your house.', score: (g) => (tot(g) >= 2000000 ? 50 + Math.min(40, tot(g) / 500000) : 0) },
  { id: 'patriarch', name: 'Patriarch of a Dynasty', text: 'You planted a family tree that will shade many generations. Your descendants carry your name with pride and some trepidation.', score: (g) => (livingDescendants(g, me(g)).length >= 4 ? 55 + livingDescendants(g, me(g)).length * 3 : 0) },
  { id: 'shadow', name: 'The Shadow Behind the Throne', text: 'History books have little to say about you — which is exactly how you wanted it, and how those who knew you recall it.', score: (g) => (lifeOf(g).infamy >= 35 || lifeOf(g).careerLog.some((c) => c.career === 'assassin' && c.peak >= 2) ? 55 + lifeOf(g).infamy / 2 : 0) },
  { id: 'saint', name: 'The Beloved Healer', text: 'Countless people owed their lives to you. When you passed, the whole district came to the funeral.', score: (g) => ((peakLevel(lifeOf(g), 'healer') >= 3 || peakLevel(lifeOf(g), 'priest') >= 3) && lifeOf(g).reputation >= 40 ? 65 : 0) },
  { id: 'fallen', name: 'The Fallen Champion', text: 'You fell in the thick of battle, blade in hand. The songs claim you died laughing.', score: (_g, cause) => (/battle|slain|wounds|fell/i.test(cause) ? 58 : 0) },
  { id: 'cut-short', name: 'A Light Extinguished Early', text: 'Your story was cut short before its prime. Those who knew you wondered what you might have become.', score: (g) => ((g.year - me(g).birthYear) < 28 ? 85 : 0) },
  { id: 'corrupted', name: 'Consumed by the Forbidden', text: 'You listened to whispers that should not be heard. What remained of you at the end was something else.', score: (g) => (lifeOf(g).magic.corruption >= 40 || lifeOf(g).magic.forbidden >= 70 ? 62 : 0) },
  { id: 'explorer', name: 'The Great Wanderer', text: 'You walked more of Etheria than any cartographer. The blank spaces on maps gradually bore your handwriting.', score: (g) => (lifeOf(g).discovered.length >= 7 ? 50 + lifeOf(g).discovered.length : 0) },
  { id: 'quiet', name: 'A Quiet and Happy Life', text: 'You never wore a crown or slew a dragon. You were loved, and you loved, and that is a rarer treasure than either.', score: (g) => (lifeOf(g).happiness >= 62 && lifeOf(g).fame < 25 ? 48 : 0) },
  { id: 'wanderer', name: 'The Forgotten Wanderer', text: 'Your passing was quiet, your name soon half-forgotten. Yet everyone leaves some thread in the great tapestry.', score: () => 10 },
];
export function determineEnding(g: GameState, cause: string): EndingDef {
  let best = ENDINGS[ENDINGS.length - 1], bs = -1;
  for (const e of ENDINGS) { const s = e.score(g, cause); if (s > bs) { bs = s; best = e; } }
  return best;
}
void fullName;
