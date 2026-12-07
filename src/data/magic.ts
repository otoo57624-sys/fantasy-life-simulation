import type { SchoolId } from '../engine/types';

export interface SchoolDef { id: SchoolId; name: string; color: string; desc: string; rarity: 'common' | 'uncommon' | 'rare' | 'legendary'; opposite?: SchoolId; icon: string }
export interface SpellDef { id: string; school: SchoolId; name: string; tier: number; mana: number; need: number; desc: string; kind: 'combat' | 'utility' | 'heal' | 'divination' | 'summon' }

export const SCHOOL_DEFS: Record<SchoolId, SchoolDef> = {
  fire: { id: 'fire', name: 'Fire', color: '#e2552d', desc: 'Flame, heat and the hunger of the forge. Destructive and purifying.', rarity: 'common', opposite: 'water', icon: '🔥' },
  water: { id: 'water', name: 'Water', color: '#3f8fd8', desc: 'Tides, rain and healing currents. Adaptive and patient.', rarity: 'common', opposite: 'fire', icon: '💧' },
  wind: { id: 'wind', name: 'Wind', color: '#8fd8c8', desc: 'Gales and the art of motion. Swift, unseen, and free.', rarity: 'common', opposite: 'earth', icon: '🌪️' },
  earth: { id: 'earth', name: 'Earth', color: '#9a7b4a', desc: 'Stone, metal and bedrock. Steadfast and protective.', rarity: 'common', opposite: 'wind', icon: '⛰️' },
  lightning: { id: 'lightning', name: 'Lightning', color: '#f3e04a', desc: 'The sudden spark of storm and thought. Fast and volatile.', rarity: 'uncommon', opposite: 'earth', icon: '⚡' },
  ice: { id: 'ice', name: 'Ice', color: '#a8e0f8', desc: 'Frost and stillness. Cold control, precision and endurance.', rarity: 'uncommon', opposite: 'fire', icon: '❄️' },
  light: { id: 'light', name: 'Light', color: '#ffe48a', desc: 'Radiance, truth and healing. Reveals what hides.', rarity: 'uncommon', opposite: 'darkness', icon: '☀️' },
  darkness: { id: 'darkness', name: 'Darkness', color: '#6a4a9a', desc: 'Shadow, secrecy and fear. Stealth and corruption.', rarity: 'uncommon', opposite: 'light', icon: '🌑' },
  nature: { id: 'nature', name: 'Nature', color: '#58b048', desc: 'Growth, beasts and the green world. Heals and binds.', rarity: 'common', opposite: 'blood', icon: '🌿' },
  blood: { id: 'blood', name: 'Blood', color: '#b01e3a', desc: 'Life-force as currency. Powerful, costly, and frowned upon.', rarity: 'rare', opposite: 'nature', icon: '🩸' },
  spirit: { id: 'spirit', name: 'Spirit', color: '#b8c8f0', desc: 'Souls, dreams and the veil between worlds.', rarity: 'rare', icon: '👻' },
  time: { id: 'time', name: 'Time', color: '#d8a838', desc: 'Moments, memory and consequence. Dangerously subtle.', rarity: 'legendary', opposite: 'space', icon: '⏳' },
  space: { id: 'space', name: 'Space', color: '#5878e8', desc: 'Distance, doors and folded geometry.', rarity: 'legendary', opposite: 'time', icon: '🌀' },
  void: { id: 'void', name: 'Void', color: '#3a2a5a', desc: 'Nothingness itself. Unmakes and devours; whispers of the abyss.', rarity: 'legendary', icon: '🕳️' },
  ancient: { id: 'ancient', name: 'Ancient Magic', color: '#e8a8ff', desc: 'The primal tongue of creation that predates the schools themselves.', rarity: 'legendary', icon: '✨' },
};

const sp = (school: SchoolId, name: string, tier: number, desc: string, kind: SpellDef['kind']): SpellDef => ({
  id: `${school}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, school, name, tier, mana: 4 + tier * 6, need: (tier - 1) * 20 + (tier > 1 ? 5 : 0), desc, kind,
});

const raw: [SchoolId, [string, number, string, SpellDef['kind']][]][] = [
  ['fire', [['Ember Spark', 1, 'Kindle a flame in the palm.', 'utility'], ['Fire Lance', 2, 'A narrow spear of flame.', 'combat'], ['Wall of Cinders', 3, 'A barrier of burning ash.', 'combat'], ['Phoenix Rite', 4, 'Burn out sickness and renew vitality.', 'heal'], ['Sun-Forged Cataclysm', 5, 'A sunburst that levels fortresses.', 'combat']]],
  ['water', [['Dew Ward', 1, 'Purify water and soothe small wounds.', 'heal'], ['Tidal Lash', 2, 'A whip of pressurized water.', 'combat'], ['Mist Veil', 3, 'Conceal a party in fog.', 'utility'], ['Deep Current', 4, 'Command seas and rivers.', 'utility'], ['Leviathan Call', 5, 'Summon the sea\'s great guardian.', 'summon']]],
  ['wind', [['Breeze Step', 1, 'Lighten the body for swift travel.', 'utility'], ['Cutting Gale', 2, 'Blades of compressed air.', 'combat'], ['Stormcall Whisper', 3, 'Speak across leagues on the wind.', 'divination'], ['Sky Walk', 4, 'Walk upon the open air.', 'utility'], ['Tempest Crown', 5, 'Gather a storm around you.', 'combat']]],
  ['earth', [['Stone Skin', 1, 'Harden the body against blows.', 'utility'], ['Rock Spear', 2, 'Raise a spike of stone.', 'combat'], ['Iron Bulwark', 3, 'Raise a fortress wall.', 'utility'], ['Seismic Step', 4, 'Shake the ground and sense all that walks.', 'divination'], ['Titan\'s Awakening', 5, 'Animate a mountain guardian.', 'summon']]],
  ['lightning', [['Static Touch', 1, 'A stinging shock.', 'combat'], ['Chain Bolt', 2, 'A lightning arc that leaps between foes.', 'combat'], ['Quickthought', 3, 'Accelerate the mind and reflexes.', 'utility'], ['Thunder Armor', 4, 'Wrap yourself in crackling plate.', 'utility'], ['Heaven\'s Judgment', 5, 'Call down divine storm.', 'combat']]],
  ['ice', [['Frost Touch', 1, 'Chill and preserve.', 'utility'], ['Ice Shard', 2, 'Volley of freezing spikes.', 'combat'], ['Glacier Wall', 3, 'Seal a pass with ice.', 'utility'], ['Winter\'s Hush', 4, 'Slow all motion around you.', 'combat'], ['Absolute Zero', 5, 'Freeze the world into stillness.', 'combat']]],
  ['light', [['Candle Glow', 1, 'A steady, warm light.', 'utility'], ['Healing Radiance', 2, 'Mend wounds with golden light.', 'heal'], ['Truthsight', 3, 'Reveal falsehood and illusion.', 'divination'], ['Dawn Ward', 4, 'Protect an area from darkness.', 'utility'], ['Angel\'s Hand', 5, 'Restore even the nearly dead.', 'heal']]],
  ['darkness', [['Shadow Cloak', 1, 'Blend with shadow.', 'utility'], ['Night Bolt', 2, 'A lance of unlight.', 'combat'], ['Fear Whisper', 3, 'Plant dread in a mind.', 'combat'], ['Umbral Step', 4, 'Slip from shadow to shadow.', 'utility'], ['Eclipse Throne', 5, 'Plunge a city into night.', 'combat']]],
  ['nature', [['Seedsong', 1, 'Encourage growth in plants.', 'utility'], ['Thornwhip', 2, 'Animate vines as weapons.', 'combat'], ['Beast Bond', 3, 'Befriend wild creatures.', 'summon'], ['Verdant Renewal', 4, 'Restore the land and the wounded.', 'heal'], ['Heart of the Forest', 5, 'Awaken the old forest itself.', 'summon']]],
  ['blood', [['Bloodsense', 1, 'Sense life nearby.', 'divination'], ['Crimson Lash', 2, 'Turn your own blood into a blade.', 'combat'], ['Sanguine Bond', 3, 'Share wounds and strength.', 'utility'], ['Vital Drain', 4, 'Steal life from foes.', 'combat'], ['Crimson Sovereign', 5, 'Command the blood of an army.', 'summon']]],
  ['spirit', [['Spirit Sight', 1, 'See ghosts and lingering emotion.', 'divination'], ['Soul Mend', 2, 'Soothe a wounded mind.', 'heal'], ['Dreamwalk', 3, 'Enter the dreams of others.', 'divination'], ['Ancestor\'s Council', 4, 'Summon the counsel of the dead.', 'summon'], ['Veil Breaker', 5, 'Tear open the veil between worlds.', 'summon']]],
  ['time', [['Moment\'s Pause', 1, 'Stretch a heartbeat.', 'utility'], ['Echo Step', 2, 'Replay your last step to evade harm.', 'utility'], ['Aged Hand', 3, 'Rot or restore an object by years.', 'utility'], ['Stasis', 4, 'Freeze a creature in time.', 'combat'], ['Chronicle Rewrite', 5, 'Nudge a single recent event.', 'utility']]],
  ['space', [['Pocket Rift', 1, 'A tiny extradimensional store.', 'utility'], ['Blink', 2, 'Short-range teleport.', 'utility'], ['Gate Sense', 3, 'Feel portals and ley lines.', 'divination'], ['Folded Road', 4, 'Shorten a journey by leagues.', 'utility'], ['Worldgate', 5, 'Open a doorway between cities.', 'utility']]],
  ['void', [['Hollow Touch', 1, 'Unmake a trifling object.', 'combat'], ['Entropy Bolt', 2, 'A bolt that erodes matter.', 'combat'], ['Abyssal Whisper', 3, 'Hear the Void\'s secrets.', 'divination'], ['Null Field', 4, 'Silence magic in an area.', 'utility'], ['Oblivion\'s Hunger', 5, 'Consume a fortress in nothing.', 'combat']]],
  ['ancient', [['Primal Word', 1, 'A single syllable of creation.', 'utility'], ['Rune of Binding', 2, 'Inscribe ancient oaths.', 'utility'], ['Echo of Empires', 3, 'Channel the memory of forgotten kings.', 'divination'], ['Star-Priest\'s Blessing', 4, 'Bless with the Aurel power.', 'heal'], ['World-Song', 5, 'Sing a fragment of the first song.', 'summon']]],
];

export const SPELLS: SpellDef[] = raw.flatMap(([s, list]) => list.map(([n, t, d, k]) => sp(s, n, t, d, k)));
export const SPELL_BY_ID: Record<string, SpellDef> = Object.fromEntries(SPELLS.map((s) => [s.id, s]));

export const RARE_ABILITIES: Record<string, { name: string; desc: string; manaBonus: number; powerBonus: number }> = {
  wellspring: { name: 'Mana Wellspring', desc: 'Your reserves are far deeper than any mortal\'s.', manaBonus: 40, powerBonus: 0 },
  spellweaver: { name: 'Spellweaver', desc: 'You blend spells from different schools with uncanny grace.', manaBonus: 0, powerBonus: 8 },
  truesight: { name: 'Truesight', desc: 'Illusions and lies seldom fool you.', manaBonus: 5, powerBonus: 3 },
  deathless: { name: 'Deathless Mind', desc: 'Your spirit resists corruption and fear.', manaBonus: 0, powerBonus: 3 },
  chronosense: { name: 'Chronosense', desc: 'You feel moments before they arrive.', manaBonus: 5, powerBonus: 6 },
  dragonvoice: { name: 'Dragon Voice', desc: 'Your words carry elemental command.', manaBonus: 10, powerBonus: 6 },
  echo: { name: 'Echo of the Ancients', desc: 'Memories of a forgotten empire rise in your dreams.', manaBonus: 15, powerBonus: 8 },
  starborn: { name: 'Starborn', desc: 'Starlight answers your call at night.', manaBonus: 15, powerBonus: 5 },
};

export const INSTITUTIONS = [
  { id: 'spire', name: 'Spire of Aurelith', desc: 'The oldest magic academy, floating above the crystal cliffs of Aurelheim.', schools: ['light', 'wind', 'time', 'ancient'] as SchoolId[] },
  { id: 'emberhall', name: 'Emberhall Conservatory', desc: 'A volcanic school that teaches the elemental arts with brutal rigor.', schools: ['fire', 'earth', 'lightning'] as SchoolId[] },
  { id: 'verdant', name: 'The Verdant Circle', desc: 'A druidic university grown from living trees.', schools: ['nature', 'water', 'spirit'] as SchoolId[] },
  { id: 'umbral', name: 'Umbral Cloister', desc: 'A secretive college of shadow, blood and void, tolerated by treaty.', schools: ['darkness', 'blood', 'void', 'space'] as SchoolId[] },
];

export const FORBIDDEN_TEXTS = [
  'The Whisper Codex', 'Unwritten Names of the Void', 'The Book of Red Hours', 'Fragments of the Hollow Throne', 'The Drowned King\'s Liturgy',
];
