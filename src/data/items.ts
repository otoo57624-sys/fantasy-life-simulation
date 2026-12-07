import type { AttrId, ItemCat, SkillId } from '../engine/types';

export interface ItemDef {
  id: string; name: string; cat: ItemCat; desc: string; value: number; // copper
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  slot?: 'weapon' | 'armor' | 'clothing' | 'trinket';
  attrs?: Partial<Record<AttrId, number>>; skills?: Partial<Record<SkillId, number>>;
  power?: number; defense?: number; mana?: number;
  use?: { health?: number; mana?: number; happiness?: number; attr?: Partial<Record<AttrId, number>>; skill?: Partial<Record<SkillId, number>>; mastery?: number; forbidden?: number; label: string };
  shop?: boolean; // sold in markets
}

const I = (d: ItemDef): ItemDef => d;

export const ITEMS: ItemDef[] = [
  I({ id: 'dagger', name: 'Iron Dagger', cat: 'weapon', desc: 'A plain, reliable blade for travelers and cutpurses alike.', value: 900, rarity: 'common', slot: 'weapon', power: 3, shop: true }),
  I({ id: 'shortsword', name: 'Steel Shortsword', cat: 'weapon', desc: 'Well-balanced steel from a respected smithy.', value: 3500, rarity: 'common', slot: 'weapon', power: 6, shop: true }),
  I({ id: 'longsword', name: 'Knight\'s Longsword', cat: 'weapon', desc: 'A hand-and-a-half sword with a fine, patterned blade.', value: 14000, rarity: 'uncommon', slot: 'weapon', power: 10, shop: true }),
  I({ id: 'warhammer', name: 'Dwarven Warhammer', cat: 'weapon', desc: 'Runed head, hickory haft. It rings like a bell on impact.', value: 22000, rarity: 'uncommon', slot: 'weapon', power: 12, attrs: { strength: 2 }, shop: true }),
  I({ id: 'hunting-bow', name: 'Hunting Bow', cat: 'weapon', desc: 'A yew bow strung with gut. Quiet and accurate.', value: 2500, rarity: 'common', slot: 'weapon', power: 5, skills: { survival: 2 }, shop: true }),
  I({ id: 'mage-staff', name: 'Oakheart Staff', cat: 'weapon', desc: 'A focusing staff that steadies the flow of mana.', value: 9000, rarity: 'uncommon', slot: 'weapon', power: 3, mana: 20, skills: { arcana: 3 }, shop: true }),
  I({ id: 'moonblade', name: 'Moonblade of the Vael', cat: 'weapon', desc: 'An elven blade that seems to drink moonlight. It hums near ruins of the elder age.', value: 190000, rarity: 'rare', slot: 'weapon', power: 18, attrs: { agility: 3, magicPotential: 3 } }),
  I({ id: 'leather', name: 'Leather Jerkin', cat: 'armor', desc: 'Boiled leather, stitched and oiled.', value: 2000, rarity: 'common', slot: 'armor', defense: 3, shop: true }),
  I({ id: 'chainmail', name: 'Chainmail Hauberk', cat: 'armor', desc: 'Interlocked rings, heavy but dependable.', value: 12000, rarity: 'uncommon', slot: 'armor', defense: 7, shop: true }),
  I({ id: 'plate', name: 'Knightly Plate Armor', cat: 'armor', desc: 'Full plate, fitted by a master armorer.', value: 80000, rarity: 'rare', slot: 'armor', defense: 12, shop: true }),
  I({ id: 'dragonscale', name: 'Dragonscale Mantle', cat: 'armor', desc: 'Scales shed by an elder wyrm, still warm to the touch.', value: 320000, rarity: 'legendary', slot: 'armor', defense: 15, attrs: { strength: 2, leadership: 3 } }),
  I({ id: 'commoner-clothes', name: 'Commoner\'s Clothes', cat: 'clothing', desc: 'Homespun wool and linen. Serviceable.', value: 300, rarity: 'common', slot: 'clothing', shop: true }),
  I({ id: 'merchant-coat', name: 'Merchant\'s Coat', cat: 'clothing', desc: 'Fine dyed wool with a velvet collar. Makes a good impression.', value: 4500, rarity: 'common', slot: 'clothing', attrs: { charisma: 2 }, shop: true }),
  I({ id: 'noble-finery', name: 'Noble Finery', cat: 'clothing', desc: 'Silk, brocade and a house crest in gold thread.', value: 30000, rarity: 'uncommon', slot: 'clothing', attrs: { charisma: 4, leadership: 2 }, shop: true }),
  I({ id: 'scholar-robes', name: 'Scholar\'s Robes', cat: 'clothing', desc: 'Ink-stained but dignified. Many pockets.', value: 3000, rarity: 'common', slot: 'clothing', skills: { scholarship: 2 }, shop: true }),
  I({ id: 'archmage-robes', name: 'Archmage\'s Vestments', cat: 'clothing', desc: 'Woven with silver sigils that pulse faintly.', value: 120000, rarity: 'rare', slot: 'clothing', mana: 40, attrs: { magicPotential: 4 } }),
  I({ id: 'healing-potion', name: 'Healing Draught', cat: 'potion', desc: 'A bitter red tonic that knits flesh and eases pain.', value: 800, rarity: 'common', use: { health: 25, label: 'Drink' }, shop: true }),
  I({ id: 'greater-healing', name: 'Greater Healing Elixir', cat: 'potion', desc: 'Glowing and sweet; the sort of thing an alchemist guards.', value: 5500, rarity: 'uncommon', use: { health: 60, label: 'Drink' }, shop: true }),
  I({ id: 'mana-potion', name: 'Mana Tonic', cat: 'potion', desc: 'Silver liquid that tingles on the tongue.', value: 1200, rarity: 'common', use: { mana: 40, label: 'Drink' }, shop: true }),
  I({ id: 'wisdom-draught', name: 'Draught of Insight', cat: 'potion', desc: 'Lends a sharpened mind for a season; lingering effects.', value: 9000, rarity: 'uncommon', use: { attr: { intelligence: 1, wisdom: 1 }, label: 'Drink' } }),
  I({ id: 'elixir-fortune', name: 'Elixir of Fortune', cat: 'potion', desc: 'Liquid gold that makes coincidences kinder.', value: 16000, rarity: 'rare', use: { attr: { luck: 2 }, label: 'Drink' } }),
  I({ id: 'iron-ore', name: 'Iron Ore', cat: 'material', desc: 'Raw ore for the forge.', value: 400, rarity: 'common', shop: true }),
  I({ id: 'herbs', name: 'Bundle of Moonpetal Herbs', cat: 'material', desc: 'Fragrant herbs for medicine and potions.', value: 300, rarity: 'common', shop: true }),
  I({ id: 'timber', name: 'Seasoned Timber', cat: 'material', desc: 'Good timber from the northern woods.', value: 350, rarity: 'common', shop: true }),
  I({ id: 'mana-crystal', name: 'Mana Crystal', cat: 'material', desc: 'A crystallized knot of ley energy.', value: 3500, rarity: 'uncommon', shop: true }),
  I({ id: 'dragon-scale', name: 'Dragon Scale', cat: 'material', desc: 'Nearly impervious and prized by smiths.', value: 28000, rarity: 'rare' }),
  I({ id: 'primer', name: 'Village Primer', cat: 'book', desc: 'Letters, numbers and moral fables for the young.', value: 600, rarity: 'common', use: { skill: { scholarship: 2 }, label: 'Study' }, shop: true }),
  I({ id: 'treatise-arcana', name: 'Treatise on Elementary Arcana', cat: 'book', desc: 'A standard text for beginning mages.', value: 4000, rarity: 'common', use: { skill: { arcana: 4 }, mastery: 6, label: 'Study' }, shop: true }),
  I({ id: 'tactics', name: 'Marshal Valdrin\'s Tactics', cat: 'book', desc: 'Classic maneuvers of the Northern campaigns.', value: 3800, rarity: 'common', use: { skill: { command: 5, combat: 2 }, label: 'Study' }, shop: true }),
  I({ id: 'herbal', name: 'The Healer\'s Compendium', cat: 'book', desc: 'Remedies, poultices and the care of the sick.', value: 3200, rarity: 'common', use: { skill: { medicine: 5 }, label: 'Study' }, shop: true }),
  I({ id: 'trader-ledger', name: 'The Merchant\'s Ledger', cat: 'book', desc: 'Accounting, price-sense and the habits of markets.', value: 3000, rarity: 'common', use: { skill: { commerce: 5 }, label: 'Study' }, shop: true }),
  I({ id: 'forbidden-codex', name: 'The Whisper Codex', cat: 'book', desc: 'A forbidden grimoire. Reading it changes you.', value: 60000, rarity: 'rare', use: { forbidden: 12, mastery: 12, label: 'Read (dangerous)' } }),
  I({ id: 'sun-amulet', name: 'Amulet of the Dawn', cat: 'artifact', desc: 'A golden amulet radiating faint warmth; a blessing of the Radiant Concord.', value: 70000, rarity: 'rare', slot: 'trinket', attrs: { wisdom: 3, luck: 2 }, mana: 25 }),
  I({ id: 'orb-seeing', name: 'Orb of Distant Seeing', cat: 'artifact', desc: 'A crystal sphere that shows brief glimpses of far places.', value: 110000, rarity: 'rare', slot: 'trinket', attrs: { intelligence: 3 }, skills: { scholarship: 4 }, mana: 20 }),
  I({ id: 'starforged-ring', name: 'Starforged Signet', cat: 'artifact', desc: 'A ring cast in a falling star; it recognizes ancient blood.', value: 240000, rarity: 'legendary', slot: 'trinket', attrs: { magicPotential: 6, leadership: 3 }, mana: 50 }),
  I({ id: 'crown-ash', name: 'Crown of Ash', cat: 'artifact', desc: 'A brittle black crown that whispers of kingdoms that burned.', value: 300000, rarity: 'legendary', slot: 'trinket', attrs: { leadership: 5, charisma: 3 }, mana: 30 }),
  I({ id: 'ancient-coin', name: 'Aurel Sky-Coin', cat: 'collectible', desc: 'A coin from the vanished Aurel Empire, stamped with a sunburst.', value: 8000, rarity: 'uncommon' }),
  I({ id: 'dragon-egg', name: 'Fossilized Dragon Egg', cat: 'collectible', desc: 'A heavy stone egg, warm on cold nights.', value: 90000, rarity: 'rare' }),
  I({ id: 'sunken-idol', name: 'Sunken King\'s Idol', cat: 'collectible', desc: 'A jade idol dredged from Khemri\'s drowned halls.', value: 25000, rarity: 'uncommon' }),
  I({ id: 'rune-tablet', name: 'Rune Tablet of the Deepkings', cat: 'collectible', desc: 'Dwarven writing that scholars still dispute.', value: 18000, rarity: 'uncommon' }),
  I({ id: 'royal-seal', name: 'Seal of Passage', cat: 'quest', desc: 'A wax-sealed writ granting access to royal archives.', value: 0, rarity: 'uncommon' }),
  I({ id: 'sealed-letter', name: 'Sealed Letter', cat: 'quest', desc: 'A letter you were told not to open.', value: 0, rarity: 'common' }),
];

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const RECIPES: { id: string; out: string; needs: Record<string, number>; skill: SkillId; level: number; name: string }[] = [
  { id: 'r-dagger', out: 'dagger', needs: { 'iron-ore': 1 }, skill: 'craft', level: 10, name: 'Forge a Dagger' },
  { id: 'r-sword', out: 'shortsword', needs: { 'iron-ore': 3 }, skill: 'craft', level: 30, name: 'Forge a Shortsword' },
  { id: 'r-warhammer', out: 'warhammer', needs: { 'iron-ore': 6, timber: 1 }, skill: 'craft', level: 55, name: 'Forge a Warhammer' },
  { id: 'r-bow', out: 'hunting-bow', needs: { timber: 2 }, skill: 'craft', level: 20, name: 'Carve a Hunting Bow' },
  { id: 'r-staff', out: 'mage-staff', needs: { timber: 2, 'mana-crystal': 1 }, skill: 'craft', level: 45, name: 'Craft a Focusing Staff' },
  { id: 'r-heal', out: 'healing-potion', needs: { herbs: 2 }, skill: 'medicine', level: 12, name: 'Brew Healing Draught' },
  { id: 'r-mana', out: 'mana-potion', needs: { herbs: 1, 'mana-crystal': 1 }, skill: 'arcana', level: 25, name: 'Brew Mana Tonic' },
  { id: 'r-greater', out: 'greater-healing', needs: { herbs: 4, 'mana-crystal': 1 }, skill: 'medicine', level: 50, name: 'Distill Greater Healing' },
];

export const HOUSING = [
  { id: 'family', name: 'Family Home', cost: 0, desc: 'Living with relatives.' },
  { id: 'room', name: 'Rented Room', cost: 2400, desc: 'A modest room above an inn or shop.' },
  { id: 'rented', name: 'Rented House', cost: 9000, desc: 'A proper home with a hearth and garden.' },
  { id: 'owned', name: 'Owned Property', cost: 0, desc: 'Live in your own property (upkeep applies).' },
] as const;
export const DIETS = [
  { name: 'Frugal', cost: 1800, health: -1, happy: -2, desc: 'Porridge, bread and whatever the season brings.' },
  { name: 'Modest', cost: 3600, health: 0, happy: 0, desc: 'Honest meals with a little meat and ale.' },
  { name: 'Comfortable', cost: 8000, health: 1, happy: 2, desc: 'Varied tables, spiced wine and sweets at festivals.' },
  { name: 'Lavish', cost: 24000, health: 1, happy: 3, desc: 'Banquets, imported delicacies and attendants.' },
];
export const PROPERTY_TYPES = [
  { kind: 'cottage', name: 'Cottage', price: 45000, rent: 0.05, desc: 'A snug cottage on the edge of town.' },
  { kind: 'house', name: 'Townhouse', price: 180000, rent: 0.055, desc: 'A sturdy townhouse near the market.' },
  { kind: 'shop', name: 'Shop & Workshop', price: 320000, rent: 0.08, desc: 'A shop with a living space above. Produces trade income.' },
  { kind: 'manor', name: 'Manor', price: 1400000, rent: 0.045, desc: 'A walled manor with fields and servants.' },
  { kind: 'estate', name: 'Grand Estate', price: 6000000, rent: 0.04, desc: 'Lands, tenants and a name that carries.' },
] as const;
