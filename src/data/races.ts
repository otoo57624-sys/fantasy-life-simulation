import type { AttrId, RaceId, SchoolId, TraitId } from '../engine/types';

export interface RaceDef {
  id: RaceId; name: string; plural: string; tagline: string; lore: string; culture: string; society: string;
  lifespan: number; lifeScale: number;
  strengths: string[]; weaknesses: string[]; abilities: string[];
  attrMod: Partial<Record<AttrId, number>>;
  magicRate: number; schools: Partial<Record<SchoolId, number>>;
  traitBias: Partial<Record<TraitId, number>>;
  weight: number; fertility: [number, number];
  skin: string[]; hair: string[]; eyes: string[];
  appearance: string[];
  names: { fs: string[]; me: string[]; fe: string[]; ls: string[]; le: string[] };
  homeBiome: number[]; // terrain ids
  classBias: number; // shifts social class (negative = poorer)
}

const P = (s: string) => s.split(' ');

export const RACE_DEFS: Record<RaceId, RaceDef> = {
  human: {
    id: 'human', name: 'Human', plural: 'Humans', tagline: 'Short-lived, restless, endlessly adaptable.',
    lore: 'Humans arrived in Etheria after the Sundering, a scattered people who learned to build crowns and cities faster than any elder race. Their brief lives burn with urgency, and every generation rewrites the map.',
    culture: 'Kingdoms, guilds and trade leagues. Customs vary wildly from valley to valley, united by ambition and the habit of remembering ancestors in song.',
    society: 'Feudal monarchies, mercantile republics and temple-states. Class mobility is possible, if rare, and families matter greatly.',
    lifespan: 80, lifeScale: 1, strengths: ['Adaptable learners', 'Large families', 'Social mobility'], weaknesses: ['Short lifespan', 'Modest innate magic'], abilities: ['Hero\'s Spark (rare surge of fortune)', 'Quick Study'],
    attrMod: {}, magicRate: 0.38, schools: { fire: 10, water: 10, wind: 10, earth: 10, lightning: 7, ice: 6, light: 8, darkness: 5, nature: 7, blood: 3, spirit: 5, time: 0.5, space: 0.5, void: 0.3, ancient: 0.2 },
    traitBias: { ambitious: 1.5, curious: 1.2 }, weight: 38, fertility: [17, 40],
    skin: P('#f1c9a5 #e0ac86 #c68b63 #9c6a45 #6d4630 #f6d9bd'), hair: P('#2b1b12 #5a3a22 #8a5a2b #d6a64a #a33a1c #c9c9c9 #111111'), eyes: P('#3a5a8a #4a7a3a #6b4a2a #2a2a2a #6a6a8a'),
    appearance: ['weathered features', 'an open, expressive face', 'strong brow and quick eyes', 'a freckled, sun-touched complexion'],
    names: { fs: P('Al Ber Cor Dar Ed Fen Gar Hal Ire Jor Kel Lor Mar Nor Osw Per Quin Rol Sig Tam Ulr Vic Wil Aer Bra Cal Del Eli'), me: P('a e i o a an el ar en or'), fe: P('ric ard wyn ton mund bert gar len dric vin mar bran lan'), ls: P('Black Bright Cold Dun Ever Fair Grey Hollow Iron Kings Long Marsh Oak Raven Stone Thorn West White Wolf Ash'), le: P('wood ford field wick brook ley stead hart worth vale wright moor') },
    homeBiome: [1, 2], classBias: 0,
  },
  highElf: {
    id: 'highElf', name: 'High Elf', plural: 'High Elves', tagline: 'Starlit scholars of the first age.',
    lore: 'High Elves are the last heirs of the Vael\'thar Concord, an immortal civilization that bent starlight into law. They speak of centuries the way humans speak of seasons, and their pride is as old as their libraries.',
    culture: 'Crystal spires, ritual poetry, lineage-houses and the Long Debate — an argument that has continued for four hundred years.',
    society: 'Aristocratic houses ruled by councils of elders. Birth rank, mastery of art and magical skill determine standing.',
    lifespan: 340, lifeScale: 4, strengths: ['Great magical affinity', 'Keen intellect', 'Longevity'], weaknesses: ['Arrogance', 'Slow to adapt', 'Low fertility'], abilities: ['Starsight (see in darkness)', 'Spell Memory'],
    attrMod: { intelligence: 10, wisdom: 6, magicPotential: 14, charisma: 4, strength: -6, luck: -2 }, magicRate: 0.9, schools: { light: 18, wind: 12, water: 10, spirit: 10, time: 3, space: 3, fire: 4, ice: 8, nature: 5, ancient: 1.5, void: 0.3 },
    traitBias: { arrogant: 2, intelligent: 1.8, disciplined: 1.4 }, weight: 6, fertility: [60, 220],
    skin: P('#f4e3cf #efd2b4 #e7d7e8 #d8c7a6'), hair: P('#f2eee0 #d9d2b0 #bcb7d6 #e8c85a #6a6a8a'), eyes: P('#5a8fd0 #8f6ad0 #4fc0a8 #d0b050'),
    appearance: ['elegant, long-limbed grace', 'luminous eyes and tapered ears', 'ageless, sharp-boned features', 'hair that seems to catch starlight'],
    names: { fs: P('Ae El Gal Ith Lor Mir Nae Sil Tha Ura Vae Cel Fae Ily Ori'), me: P('a e i o ae ia el'), fe: P('riel anor ithil wen dir las nor thil andra eth'), ls: P('Silver Star Moon Dawn Sun Crystal Morning Eternal Light Gold Heaven Sky'), le: P('song whisper blade weaver bloom spire lance mantle crown veil') },
    homeBiome: [1, 5], classBias: 1,
  },
  woodElf: {
    id: 'woodElf', name: 'Wood Elf', plural: 'Wood Elves', tagline: 'Keepers of the whispering canopies.',
    lore: 'Wood Elves broke from the High Elves ages ago to live among the Verdane forests. They believe the great trees remember every footstep and that a promise made beneath leaves cannot be broken.',
    culture: 'Treetop villages, hunting songs, seasonal rites, bonded animal companions and silent diplomacy.',
    society: 'Clan circles led by Elders of the Grove. Wealth is shared and outsiders are watched.',
    lifespan: 280, lifeScale: 3.5, strengths: ['Archery and stealth', 'Nature magic', 'Forest survival'], weaknesses: ['Distrust of outsiders', 'Poor in cities'], abilities: ['Beastspeech', 'Leaf-step'],
    attrMod: { agility: 10, wisdom: 6, magicPotential: 8, strength: -3, charisma: -2 }, magicRate: 0.8, schools: { nature: 24, wind: 12, earth: 6, water: 8, spirit: 10, light: 4, ice: 3, darkness: 2, ancient: 1 },
    traitBias: { cautious: 1.5, curious: 1.3, mysterious: 1.3 }, weight: 6, fertility: [50, 180],
    skin: P('#d9b995 #c49a70 #a98456 #8b6b4a'), hair: P('#4a3a1e #6e4b25 #2f3b1d #c2a35a #1e1e1e #7a8a4a'), eyes: P('#4fa84f #a8c04f #6aa0a0 #b88a3a'),
    appearance: ['sun-dappled skin and leaf-green eyes', 'braided hair threaded with feathers', 'lean, silent, observant bearing', 'faint bark-like markings on the forearms'],
    names: { fs: P('Ae Ael Fen Hal Lir Nym Sal Tyr Vyn Wil Yar Bri Cae Fae'), me: P('a e i o ra la'), fe: P('wyn lith ra ael ior dryn eth mir las wen'), ls: P('Leaf Moss Thorn Bark Fern Willow Wild Green Swift Quiet Dusk Brook'), le: P('step walker song runner watcher bough shade root whisper') },
    homeBiome: [2], classBias: -1,
  },
  darkElf: {
    id: 'darkElf', name: 'Dark Elf', plural: 'Dark Elves', tagline: 'Schemers of the sunless halls.',
    lore: 'Exiled from the surface after the Sundering, the Dark Elves carved cities beneath the world and bargained with shadow. Their houses play patient, lethal games of influence and trade.',
    culture: 'Obsidian citadels, glowing fungus gardens, poison-craft, contracts sealed in blood and matriarchal houses.',
    society: 'Rival noble houses intrigue under a shadow council. Loyalty is bought and betrayal expected.',
    lifespan: 300, lifeScale: 3.5, strengths: ['Shadow and blood magic', 'Stealth', 'Cunning'], weaknesses: ['Sunlight sensitivity', 'Mistrusted on the surface'], abilities: ['Shadowmeld', 'Poison Immunity'],
    attrMod: { agility: 8, intelligence: 6, charisma: 3, magicPotential: 10, luck: -2, wisdom: -2 }, magicRate: 0.85, schools: { darkness: 22, blood: 12, void: 2, ice: 6, spirit: 6, lightning: 6, earth: 6, space: 1.5, fire: 4, water: 4, ancient: 1 },
    traitBias: { ruthless: 1.8, mysterious: 1.8, ambitious: 1.4 }, weight: 5, fertility: [55, 200],
    skin: P('#5a4a6a #6a5a7a #4a4a5a #7a6a8a'), hair: P('#e8e8f0 #c8c8d8 #2a2a3a #9a9ac0'), eyes: P('#d04a4a #c04ad0 #e0d04a #4ad0d0'),
    appearance: ['ashen violet skin and pale hair', 'sharp, watchful eyes that glint in torchlight', 'an immaculate, dangerous poise', 'fine scars worn like jewelry'],
    names: { fs: P('Dro Ilh Vel Xan Zar Mal Nyr Kyl Ryl Sha Vhar Bel Ezz Uri'), me: P('a i o ae il ar'), fe: P('zil vyn dra ith rax nys thar ul riss zoth'), ls: P('Night Shadow Dusk Ash Obsidian Void Gloom Deep Black Venom Silent Ember'), le: P('veil blade fang spire thorn weaver mourn dagger crown whisper') },
    homeBiome: [3, 6], classBias: 0,
  },
  dwarf: {
    id: 'dwarf', name: 'Dwarf', plural: 'Dwarves', tagline: 'Forge-hearted keepers of stone and oath.',
    lore: 'The Dwarves descend from the Drukhar Deepkings, who sang the first mountains into shape. They hold grudges for centuries and friendships for longer, and their forges never truly go cold.',
    culture: 'Hall-cities, runic smithing, clan genealogies carved in stone and brewing contests older than most kingdoms.',
    society: 'Clan-holds under a High King and a council of guild-masters. Craftsmanship earns honor.',
    lifespan: 230, lifeScale: 3, strengths: ['Master crafting', 'Hardy bodies', 'Earth magic'], weaknesses: ['Stubborn', 'Poor with wind and light magic', 'Slow to forgive'], abilities: ['Runesmithing', 'Stone-sense'],
    attrMod: { strength: 8, discipline: 8, wisdom: 3, agility: -5, charisma: -2, magicPotential: -4 }, magicRate: 0.32, schools: { earth: 26, fire: 14, lightning: 6, ice: 4, spirit: 4, ancient: 2, blood: 2, wind: 0.5, light: 1 },
    traitBias: { disciplined: 1.8, loyal: 1.6, greedy: 1.3 }, weight: 9, fertility: [45, 150],
    skin: P('#e0b490 #c99870 #b07d58 #9a6a48'), hair: P('#7a3a18 #b5651d #3a2a1a #c9a15a #888888 #1a1a1a'), eyes: P('#4a3a2a #3a5a8a #5a7a3a #2a2a2a'),
    appearance: ['broad shoulders and a braided beard', 'soot-etched hands and steady eyes', 'a stout, thick-boned frame', 'rune tattoos along the knuckles'],
    names: { fs: P('Bor Dur Gim Thor Bal Dwal Kaz Hild Brun Rag Thrain Mor Dag Gar'), me: P('i a o u in ar'), fe: P('grim din rik bur dun mund gar drum hild run stein'), ls: P('Iron Stone Deep Gold Anvil Hammer Granite Forge Mountain Coal Rune Silver'), le: P('beard fist helm forge hold hammer delver breaker shield born') },
    homeBiome: [3], classBias: 0,
  },
  beastfolk: {
    id: 'beastfolk', name: 'Beastfolk', plural: 'Beastfolk', tagline: 'Children of tooth, feather and fur.',
    lore: 'The Beastfolk are born of old pacts between spirits and animals. Each tribe carries the aspect of a totem — wolf, fox, hawk, bear — and their instincts run deeper than any scholar can chart.',
    culture: 'Tribal moots, totem-song, hunting seasons, honor-duels and living in step with migrating herds.',
    society: 'Tribal councils led by the strongest or wisest. Honor and kinship outweigh coin.',
    lifespan: 65, lifeScale: 0.85, strengths: ['Keen senses', 'Speed and strength', 'Spirit affinity'], weaknesses: ['Prejudice in human cities', 'Short lives', 'Wild tempers'], abilities: ['Totem Form', 'Scent Tracking'],
    attrMod: { agility: 8, strength: 6, wisdom: 2, intelligence: -3, discipline: -3 }, magicRate: 0.5, schools: { nature: 16, spirit: 14, wind: 10, earth: 6, fire: 4, lightning: 5, blood: 5, darkness: 3, ice: 4, ancient: 0.8 },
    traitBias: { brave: 1.6, loyal: 1.5, rebellious: 1.3 }, weight: 10, fertility: [14, 38],
    skin: P('#c68b63 #9c6a45 #e0ac86 #7a5a40 #d9a05b'), hair: P('#6e4b25 #2b1b12 #c9c9c9 #d6a64a #a33a1c #1a1a1a'), eyes: P('#d0a020 #4a7a3a #a05a20 #6a8ad0'),
    appearance: ['pointed ears and a swishing tail', 'fur-dusted forearms and sharp canines', 'amber, slit-pupiled eyes', 'a mane-like crest of hair'],
    names: { fs: P('Ka Ru Fen Tal Sha Vor Nar Ze Mak Ria Bra Tor Yun Lys'), me: P('a e i o ra ka'), fe: P('ra ro ik ak na ri sa to ka us'), ls: P('Swift Red Grey Night Storm Silent Broken Wild Iron Moon Claw High'), le: P('claw fang paw tail mane feather eye pelt howl stride') },
    homeBiome: [2, 1], classBias: -1,
  },
  dragonkin: {
    id: 'dragonkin', name: 'Dragonkin', plural: 'Dragonkin', tagline: 'Scaled heirs of the ancient wyrms.',
    lore: 'Dragonkin trace their blood to dragons who took mortal shape to rule the early ages. Their scales shimmer with the color of their ancestor and their pride demands deeds worthy of the hoard.',
    culture: 'Fortress-aeries, trial by flame, hoard-kinship, duelling songs and oath-names taken at maturity.',
    society: 'Clan hierarchies measured by lineage, deeds and hoards. Elder wyrmblood lines hold sway.',
    lifespan: 280, lifeScale: 3.5, strengths: ['Elemental breath', 'Formidable bodies', 'Natural leaders'], weaknesses: ['Pride', 'Greed', 'Feared by others'], abilities: ['Dragon Breath', 'Scale Ward'],
    attrMod: { strength: 10, leadership: 6, magicPotential: 8, charisma: 3, agility: -2, discipline: -1 }, magicRate: 0.8, schools: { fire: 22, lightning: 10, ice: 10, wind: 8, earth: 6, light: 3, darkness: 3, blood: 5, ancient: 3, time: 0.6 },
    traitBias: { arrogant: 1.8, ambitious: 1.6, greedy: 1.6, brave: 1.4 }, weight: 4, fertility: [50, 170],
    skin: P('#b34a2a #2a7a5a #3a5aa0 #8a8a9a #a08a2a #6a3a8a'), hair: P('#2a1a1a #c9c9c9 #5a1a1a #1a2a3a'), eyes: P('#e0b020 #e04020 #20c0c0 #a0e020'),
    appearance: ['gleaming scales along the cheeks and neck', 'small curved horns and a smoldering gaze', 'imposing height and a slow, confident stride', 'a faint wisp of smoke with every breath'],
    names: { fs: P('Ar Dra Ka Ky Ma Ny Tha Va Zor Ig Sar Vyr Bal Rath'), me: P('a o u ak or ra'), fe: P('gon drax thor kar zan rax vyr mor ith gar ash'), ls: P('Flame Ember Scale Storm Thunder Wyrm Cinder Gold Ash Frost Sky Fire'), le: P('heart born crest breath claw wing hoard fang scale bane') },
    homeBiome: [3, 4], classBias: 1,
  },
  demon: {
    id: 'demon', name: 'Demon', plural: 'Demons', tagline: 'Born of the Burning Pact, bound by bargains.',
    lore: 'Demons rose from the Hollow Courts below, creatures of contract and appetite. Not all are cruel; many serve as lawyers, smiths and diplomats in the surface cities that tolerate them, while others still pursue the old Hollow Throne.',
    culture: 'Contract law, infernal bureaucracy, cathedrals of obsidian, masquerades, duels of wit and bargain-names.',
    society: 'Courts ranked by pact-power. Every bargain is binding and every favor remembered.',
    lifespan: 450, lifeScale: 5, strengths: ['Dark and blood magic', 'Charisma and bargaining', 'Fire resilience'], weaknesses: ['Distrusted', 'Vulnerable to sacred light', 'Pact-bound'], abilities: ['Infernal Contract', 'Hellfire Resistance'],
    attrMod: { charisma: 8, magicPotential: 12, intelligence: 4, strength: 3, luck: -4, wisdom: -3 }, magicRate: 0.95, schools: { darkness: 16, fire: 18, blood: 16, void: 4, spirit: 4, lightning: 5, time: 1, space: 2, ancient: 2 },
    traitBias: { ruthless: 1.7, charismatic: 1.6, ambitious: 1.5, mysterious: 1.4 }, weight: 3, fertility: [60, 260],
    skin: P('#a83a3a #7a2a4a #4a3a5a #6a1a1a #8a4a2a'), hair: P('#111111 #3a0a0a #c9c9c9 #5a1a5a'), eyes: P('#f0c020 #f04020 #d020f0 #20f0d0'),
    appearance: ['curved horns and ember-lit eyes', 'crimson skin and a forked, polite smile', 'a tail that betrays every mood', 'ink-black nails and a smell of burnt cedar'],
    names: { fs: P('Az Bal Mal Zeph Vex Mor Lil Ash Kaz Ner Abra Bel Sar Cor'), me: P('a e i o u ae'), fe: P('ael gor mon ith zul rax thos ia eth bub vash'), ls: P('Hell Ash Pact Cinder Hollow Brimstone Grim Void Sorrow Black Embers Dread'), le: P('gate thorn crown seal brand wing blight born mark binder') },
    homeBiome: [4, 3, 6], classBias: 0,
  },
  celestial: {
    id: 'celestial', name: 'Celestial', plural: 'Celestials', tagline: 'Radiant descendants of the heavenly choir.',
    lore: 'Celestials are descended from messengers who fell, willingly, to the mortal world to guard the Dawn Covenant. They bear feathered halos and the burden of long memory, serving as priests, judges and heralds.',
    culture: 'Sky-temples, choral liturgy, vows of service and the study of omens and stars.',
    society: 'Orders and choirs under the Archons. Honor, mercy and judgment shape rank.',
    lifespan: 500, lifeScale: 5.5, strengths: ['Light and spirit magic', 'Healing', 'Moral authority'], weaknesses: ['Rigid ideals', 'Low fertility', 'Vulnerable to corruption'], abilities: ['Halo Ward', 'Healing Hymn'],
    attrMod: { wisdom: 10, charisma: 8, magicPotential: 12, discipline: 4, strength: -2, luck: 2 }, magicRate: 0.95, schools: { light: 26, spirit: 16, time: 4, wind: 8, water: 6, nature: 4, space: 2, ancient: 3, fire: 2 },
    traitBias: { compassionate: 1.8, kind: 1.5, disciplined: 1.5, arrogant: 1.2 }, weight: 3, fertility: [70, 280],
    skin: P('#f8e8d0 #f0d8b8 #d8b890 #e8d0e0'), hair: P('#f8f0c0 #fff8e0 #d8d8f0 #e8c870'), eyes: P('#f0d060 #80c0f0 #c0f0f0 #f0a0d0'),
    appearance: ['soft golden light behind the eyes', 'small feathered wings folded close', 'a gentle radiance at the brow', 'hair that drifts as though in a breeze'],
    names: { fs: P('Ser Ura Eze Gab Rapha Mich Ariel Cass Zad Ith Pha Ser Luc Ana'), me: P('a i o ae el ia'), fe: P('iel aphim ael ion eth ora eon ine ael'), ls: P('Dawn Sun Gold Grace Halo Dove Heaven Morn Seraph Radiant Bright Pure'), le: P('wing herald song light vow shield star oath mantle crown') },
    homeBiome: [3, 1], classBias: 1,
  },
  halfling: {
    id: 'halfling', name: 'Halfling', plural: 'Halflings', tagline: 'Small folk with large luck.',
    lore: 'Halflings live in green hill-warrens, content with pipes, gardens and a good supper. Somehow they keep winding up at the centre of the world\'s great stories, quietly tipping the balance.',
    culture: 'Round-door burrows, festival feasts, travelling tinkers, storytelling and fiercely loyal families.',
    society: 'Village moots under a Mayor. Hospitality is sacred and gossip is the law.',
    lifespan: 120, lifeScale: 1.4, strengths: ['Remarkable luck', 'Stealth', 'Hospitality and trade'], weaknesses: ['Small stature', 'Low raw strength', 'Rarely ambitious'], abilities: ['Lucky Streak', 'Silent Step'],
    attrMod: { luck: 12, agility: 5, charisma: 3, strength: -8, leadership: -3, magicPotential: -2 }, magicRate: 0.28, schools: { nature: 14, spirit: 10, earth: 8, water: 8, wind: 6, light: 4, fire: 4, ancient: 0.5, time: 0.5 },
    traitBias: { kind: 1.5, cautious: 1.5, curious: 1.4, loyal: 1.4 }, weight: 9, fertility: [20, 70],
    skin: P('#f1c9a5 #e0ac86 #c68b63 #f6d9bd'), hair: P('#5a3a22 #8a5a2b #d6a64a #2b1b12 #a33a1c'), eyes: P('#6b4a2a #4a7a3a #3a5a8a #2a2a2a'),
    appearance: ['curly hair and rosy cheeks', 'bright, mischievous eyes', 'small, nimble hands and bare feet', 'a perpetual look of recent good humor'],
    names: { fs: P('Bil Pip Mer Sam Ros Tob Lil Wil Dai Hob Nell Pod Fro Tilly'), me: P('o a i e y u'), fe: P('bo ry lo ly bin by wise do ta mo'), ls: P('Green Under Brandy Took Hill Barley Apple Burrow Clover Fern Sweet Bramble'), le: P('hill foot bottom hand wick buck bank lea garden wise') },
    homeBiome: [1], classBias: -1,
  },
  orc: {
    id: 'orc', name: 'Orc', plural: 'Orcs', tagline: 'Strong of arm, long of memory.',
    lore: 'Orcs are a proud warrior people driven from the fertile west by the early kingdoms. They built the Ashen Hordes, raised stone strongholds in the badlands and learned that honor is a weapon sharper than any axe.',
    culture: 'War-songs, clan trials, bone-craft, honored elders and blood-brotherhood among warriors.',
    society: 'Clans led by Warchiefs chosen by trial. Strength earns respect, but wisdom earns obedience.',
    lifespan: 58, lifeScale: 0.72, strengths: ['Immense strength', 'Endurance', 'Battle cunning'], weaknesses: ['Prejudice', 'Short lives', 'Limited magic'], abilities: ['Battle Rage', 'Ironhide'],
    attrMod: { strength: 12, discipline: 2, leadership: 4, intelligence: -4, magicPotential: -8, charisma: -3 }, magicRate: 0.18, schools: { fire: 10, earth: 12, blood: 14, spirit: 10, lightning: 6, nature: 6, darkness: 5, ancient: 0.5 },
    traitBias: { brave: 1.8, loyal: 1.6, ruthless: 1.2, rebellious: 1.2 }, weight: 10, fertility: [14, 36],
    skin: P('#6a8a4a #5a7a3a #8a9a5a #7a8a6a #5a6a4a'), hair: P('#111111 #2b1b12 #4a2a1a #8a8a8a'), eyes: P('#d0a020 #a02020 #c0c040 #3a3a3a'),
    appearance: ['green-gray skin and lower tusks', 'a heavy brow and scarred shoulders', 'towering frame and a rumbling voice', 'war-paint streaks over high cheekbones'],
    names: { fs: P('Gro Mog Ug Thok Dur Naz Gor Rok Bru Sha Krag Zug Ghor Ur'), me: P('a o u ak ug'), fe: P('gash dak mak nar gul bar zug thar rok mush'), ls: P('Skull Bone Red Iron Black Ash Blood Grim Stone Thunder War Broken'), le: P('fist crusher splitter tusk render hide howl axe mane breaker') },
    homeBiome: [4, 3, 1], classBias: -1,
  },
  ancient: {
    id: 'ancient', name: 'Ancient Bloodline', plural: 'Ancient Bloodlines', tagline: 'Heirs of forgotten gods and fallen empires.',
    lore: 'Once in a century, a child is born with the blood of the Aurel Empire\'s star-priests, the Sunken Kings, or the Silent Hours — mortals whose veins carry power from before the Sundering. Prophecy follows them whether they wish it or not.',
    culture: 'None of their own; they are raised by others, hunted by cults and sought by kings, driven by dreams of vanished cities.',
    society: 'None. Bloodlines are secrets guarded by hidden orders, scholars and the cult-houses of the Unforgotten.',
    lifespan: 160, lifeScale: 2, strengths: ['Overwhelming latent power', 'Ancient memories', 'Destiny'], weaknesses: ['Hunted', 'Unstable magic', 'Isolation'], abilities: ['Echo of the Ancients', 'Awakening Surge'],
    attrMod: { magicPotential: 22, wisdom: 5, intelligence: 4, luck: 5, discipline: -4 }, magicRate: 1, schools: { ancient: 16, time: 12, space: 12, void: 12, light: 6, spirit: 8, darkness: 4, fire: 3, blood: 4 },
    traitBias: { mysterious: 2, curious: 1.6 }, weight: 0.6, fertility: [20, 90],
    skin: P('#e0c9a5 #c9a98b #b8a090 #d0b8d8'), hair: P('#e8e0f8 #2a2a4a #b8a0e8 #111111 #f0d080'), eyes: P('#c080ff #80ffe0 #ffe080 #ff8080'),
    appearance: ['eyes that flicker with starlit sigils', 'faint luminous glyphs beneath the skin', 'an unnerving stillness and a distant gaze', 'hair that shifts color in strong magic'],
    names: { fs: P('Ae Zy Ori Ila Cae Nyx Thae Vel Ish Ama Eld Lys Oth Ura'), me: P('a e i o ae ia'), fe: P('thar lyn ex ion ael ara mor eth ys oth'), ls: P('Star Hollow Elder Silent Sunken Aurel Primal First Old Ever Nameless Faded'), le: P('born blood song seed ward echo heir mark crown dream') },
    homeBiome: [1, 3, 4, 2], classBias: 0,
  },
};

export const RACE_LIST = Object.values(RACE_DEFS);
export const ancientBloodlines = ['Star-priests of Aurel', 'the Sunken Kings of Khemri', 'the Silent Hours', 'the Drukhar Deepkings', 'the Dawn Covenant', 'the Hollow Throne'];
