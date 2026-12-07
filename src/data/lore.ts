export const WORLD_NAME = 'Etheria';

export interface CultureNames { pre: string[]; kmid: string[]; ksuf: string[]; csuf: string[]; vsuf: string[]; desc: string }
const P = (s: string) => s.split(' ');
export const CULTURE_NAMES: Record<string, CultureNames> = {
  Aurelian: { pre: P('Aur El Val Cael Ser Lun Mer Ath Cor Ila Bel Gal Eld Sol Ven Ori'), kmid: P('en an or el ar'), ksuf: P('oria heim mere dor ia wen thal'), csuf: P('ford haven spire gate crest hollow bridge'), vsuf: P('wick ton by field ley'), desc: 'refined courts, crystal libraries and high-stone cities' },
  Valdrathi: { pre: P('Vor Dur Kaz Thar Grim Bor Hald Kor Skar Drak Ur Gund Rok Tor Brak Ulf'), kmid: P('a o u ag um'), ksuf: P('gar heim dun hold rak mar goth stan'), csuf: P('hold forge peak fell gard deep mount'), vsuf: P('stead burrow dun cairn hall'), desc: 'hall-cities, war-songs and mountain strongholds' },
  Solunar: { pre: P('Zah Khe Sol Amun Rha Iskan Qar Nef Tay Hesh Ash Mar Dahr Sef Kem'), kmid: P('a e i u ar'), ksuf: P('ara ur mesh ia aar eth zar'), csuf: P('oasis gate tower sands dune palace temple'), vsuf: P('well rah mir dun tal'), desc: 'sun-temples, caravan routes and glass-walled palaces' },
  Verdanic: { pre: P('Syl Fen Ael Thal Wyn Bri Cae Rhi Nym Lor Ysa Mor Dae Eth Tan Ver'), kmid: P('a e ae i an'), ksuf: P('wood grove mere vale glen thorn weald ia'), csuf: P('bough glade root wick fall stream'), vsuf: P('bark leaf brook ley nest'), desc: 'living forests, druid circles and moss-hung halls' },
  Isleborn: { pre: P('Kel Nor Tal Mar Sev Pal Ond Rav Lis Sar Cal Kor Isa Tor Mel Bar'), kmid: P('a i o e ra'), ksuf: P('is ia ora ea ay ith'), csuf: P('port harbor reef quay cove strand wharf'), vsuf: P('tide bay shoal dock spit'), desc: 'sea-lanes, harbor leagues and lantern-lit ports' },
};

export const CONTINENTS = [
  { name: 'Aurelheim', culture: 'Aurelian', cx: 25, cy: 16, r: 17, desc: 'A northern continent of crystal cliffs and ancient libraries, once the heartland of the Aurel Empire.' },
  { name: 'Valdrath', culture: 'Valdrathi', cx: 71, cy: 15, r: 17, desc: 'An east-lying land of fire-mountains, dwarven holds and the Ashen badlands.' },
  { name: 'Soluneth', culture: 'Solunar', cx: 69, cy: 42, r: 14, desc: 'A sun-scorched southern continent of deserts, caravan cities and dragon-eyries.' },
  { name: 'Verdane', culture: 'Verdanic', cx: 23, cy: 41, r: 14, desc: 'A green southwestern land of ancient forests, hidden groves and sacred glades.' },
  { name: 'The Shattered Isles', culture: 'Isleborn', cx: 47, cy: 28, r: 6, desc: 'An archipelago of free ports, pirate coves and sunken ruins left by the Sundering.' },
];

export const RELIGIONS = [
  { id: 'radiant', name: 'The Radiant Concord', god: 'Solenne, the Dawn-Bearer', desc: 'Worships light, truth and judgment. Priests keep oaths and heal the sick.', tenets: ['Honor the dawn', 'Heal before judging', 'Truth is a duty'] },
  { id: 'deeproot', name: 'Order of the Deep Root', god: 'Verdane, the Green Mother', desc: 'Nature worship centered on groves and seasonal rites.', tenets: ['Take only what you need', 'Return what you take', 'The forest remembers'] },
  { id: 'ashen', name: 'The Ashen Court', god: 'Morvath, Keeper of Endings', desc: 'Honors the dead and the sanctity of endings; keepers of tombs and memory.', tenets: ['Remember the dead', 'Death is a door', 'Debts end only in the grave'] },
  { id: 'tide', name: 'Cult of the Tide-Mother', god: 'Nerith, Mother of Waters', desc: 'Sailors\' faith of storms, harbors and drowned saints.', tenets: ['Respect the sea', 'Share the catch', 'The tide returns all things'] },
  { id: 'starforged', name: 'Starforged Covenant', god: 'Durgan, the First Smith', desc: 'Dwarven devotion to craft, ancestors and honest work.', tenets: ['Make well', 'Honor the forebears', 'A promise is iron'] },
  { id: 'hollowmoon', name: 'Way of the Hollow Moon', god: 'Ysmere, Lady of Dreams', desc: 'A mystical faith of dreams, secrets and the veil.', tenets: ['Listen to dreams', 'Keep a secret', 'Seek the unseen'] },
  { id: 'wyrmchoir', name: 'The Wyrm-Choir', god: 'Vyrmath, the First Flame', desc: 'Dragon-worship, hoard-lore and fierce pride.', tenets: ['Earn your hoard', 'Burn away weakness', 'Glory is remembered'] },
  { id: 'ancestors', name: 'The Ancestral Moot', god: 'The Ten Thousand Ancestors', desc: 'Tribal ancestor-worship; every elder speaks for the dead.', tenets: ['Honor kin', 'Fight with honor', 'The tribe endures'] },
];

export const GODS = [
  { name: 'Solenne', title: 'The Dawn-Bearer', domain: 'Light, justice, healing', legend: 'Solenne stole the first sunrise from the Void and gave it to mortals, and still weeps each evening when it fades.' },
  { name: 'Morvath', title: 'Keeper of Endings', domain: 'Death, memory, oaths', legend: 'Morvath wrote the name of every living thing in a book that never fills; when a name is crossed out, he carries the soul to rest.' },
  { name: 'Verdane', title: 'The Green Mother', domain: 'Nature, growth, beasts', legend: 'A seed from her hair became the first forest. Wood Elves say she sleeps beneath Heartroot, and the trees keep her dreams.' },
  { name: 'Nerith', title: 'Mother of Waters', domain: 'Sea, storms, fortune', legend: 'Her tears are the tides, her anger the great storms. Sailors leave coin on shore before voyages.' },
  { name: 'Durgan', title: 'The First Smith', domain: 'Craft, mountains, oaths', legend: 'Durgan forged the world\'s bones from a star\'s heart. His anvil still rings under Mount Khazrum.' },
  { name: 'Ysmere', title: 'Lady of Dreams', domain: 'Moon, secrets, sleep', legend: 'She walks the Hollow Moon, trading dreams for secrets. Some say she cut a bargain with the Void itself.' },
  { name: 'Vyrmath', title: 'The First Flame', domain: 'Fire, pride, conquest', legend: 'Vyrmath was the first dragon, who scorched the sky and from whose ashes the first Dragonkin rose.' },
  { name: 'Xhal', title: 'The Hollow King', domain: 'Void, hunger, forgetting', legend: 'A god of emptiness imprisoned in the Sundering. The wise fear his name; the foolish dream of his throne.' },
  { name: 'Aeon', title: 'The Silent Hour', domain: 'Time, fate, patience', legend: 'Aeon is said to exist in every moment at once; the Silent Hours were his priest-scholars before they vanished.' },
  { name: 'Kharos', title: 'The Warfather', domain: 'War, honor, storms', legend: 'Orc clans swear that Kharos tore lightning from the clouds and made it their first spear.' },
];

export const ANCIENT_CIVS = [
  { id: 'aurel', name: 'The Aurel Empire', era: 'c. 3000 – 1800 BD', desc: 'Star-priests who built floating sky-cities and bound lightning into law. The Sundering drowned their skyfall in fire.', relic: 'Aurel Sky-Coin' },
  { id: 'khemri', name: 'The Sunken Kings of Khemri', era: 'c. 2500 – 1500 BD', desc: 'A river-empire of jade, gold and necromantic kings who built great tombs now swallowed by sea and sand.', relic: 'Sunken King\'s Idol' },
  { id: 'vaelthar', name: 'The Vael\'thar Concord', era: 'c. 4000 – 2000 BD', desc: 'Elder elven civilization of living crystal and starlight who vanished into a closed realm called the Long Debate.', relic: 'Moonblade of the Vael' },
  { id: 'drukhar', name: 'The Drukhar Deepkings', era: 'c. 3500 – 1000 BD', desc: 'Dwarf-lords whose runesmiths forged the world-gates before a hollow plague closed their halls.', relic: 'Rune Tablet of the Deepkings' },
  { id: 'silent', name: 'The Silent Hours', era: 'unknown', desc: 'An order of time-mages who vanished in a single night, leaving clocks that still run backwards.', relic: 'Chronicle fragments' },
];

export const PROPHECIES = [
  { id: 'crown', name: 'The Sundered Crown', text: 'When the last Star-priest\'s blood wakes, a crown shall be remade and a kingdom rise from the wild places.' },
  { id: 'hour', name: 'The Thirteenth Hour', text: 'A child born under two moons will hear the Silent Hour and decide whether time is a river or a cage.' },
  { id: 'hollow', name: 'The Hollow Tide', text: 'When ten kingdoms bleed, the Hollow King shall stir; only those who carry both light and shadow can seal him anew.' },
];

export interface MonsterDef { id: string; name: string; type: string; habitat: number[]; rarity: 'common' | 'uncommon' | 'rare' | 'legendary'; power: number; lore: string; magic: string; drop: string; hist: string }
export const MONSTERS: MonsterDef[] = [
  { id: 'emberwyrm', name: 'Emberwyrm', type: 'Dragon', habitat: [3, 4], rarity: 'legendary', power: 10, lore: 'Elder fire dragons nest in dormant volcanoes, hoarding gold and the bones of kings.', magic: 'Fire breath, scale-ward, ancient cunning', drop: 'dragon-scale', hist: 'The Emberwyrm Vyrmathor burned the capital of the Third Aurelian Dynasty in 412.' },
  { id: 'frostwyrm', name: 'Frostwyrm', type: 'Dragon', habitat: [5, 3], rarity: 'legendary', power: 9, lore: 'Pale dragons of the northern glaciers whose breath freezes rivers and hearts.', magic: 'Ice breath, blizzard-call', drop: 'dragon-scale', hist: 'Old songs say the Frostwyrm sleeps below the Weeping Glacier.' },
  { id: 'wyvern', name: 'Cliff Wyvern', type: 'Wyvern', habitat: [3, 4], rarity: 'uncommon', power: 6, lore: 'Lesser kin of dragons, venomous and territorial; they raid mountain caravans.', magic: 'Venom sting, gliding dive', drop: 'dragon-scale', hist: 'Wyvern riders once served the Valdrathi marshals.' },
  { id: 'goblin', name: 'Mudfang Goblins', type: 'Goblin', habitat: [6, 2, 1], rarity: 'common', power: 2, lore: 'Cunning scavengers who raid farms in great numbers and trade stolen goods.', magic: 'None; crude traps and poisoned blades', drop: 'iron-ore', hist: 'The Goblin Moots of 733 forced three baronies to pay tribute.' },
  { id: 'warband', name: 'Outcast Warband', type: 'Orc', habitat: [1, 3, 4], rarity: 'uncommon', power: 4, lore: 'Exiled orc warriors turned bandits, or bandits who merely took orc names.', magic: 'Battle-chant, blood fury', drop: 'longsword', hist: 'Orc clan courts denounce these warbands as dishonored.' },
  { id: 'troll', name: 'Bridge Troll', type: 'Troll', habitat: [3, 6, 2], rarity: 'uncommon', power: 5, lore: 'Hulking brutes who guard old bridges and demand tolls in coin or riddles.', magic: 'Regeneration, stone-skin', drop: 'iron-ore', hist: 'The Troll of Greywater Bridge once toll-taxed a royal retinue.' },
  { id: 'cinder', name: 'Cinder Elemental', type: 'Elemental', habitat: [4, 3], rarity: 'uncommon', power: 5, lore: 'A walking mass of coals born from careless fire-mages or wild ley-fires.', magic: 'Burning aura, ash storm', drop: 'mana-crystal', hist: 'Cinder elementals marched out of Emberhall during the Great Fire.' },
  { id: 'tidal', name: 'Tidal Elemental', type: 'Elemental', habitat: [0, 6], rarity: 'uncommon', power: 5, lore: 'A rising wall of living seawater drawn to coastlines under bad moons.', magic: 'Crushing wave, drowning grip', drop: 'mana-crystal', hist: 'Harbor-cities keep bell-towers to warn of tidal elementals.' },
  { id: 'wisp', name: 'Moonlit Wisp', type: 'Spirit', habitat: [2, 6], rarity: 'common', power: 2, lore: 'Gentle forest spirits that lead travelers astray — or home.', magic: 'Illusions, soft healing light', drop: 'herbs', hist: 'Wood Elves say wisps are the memory of the first trees.' },
  { id: 'banshee', name: 'Wailing Banshee', type: 'Spirit', habitat: [6, 1, 5], rarity: 'uncommon', power: 4, lore: 'The restless dead who cry warnings of coming death.', magic: 'Terror scream, spectral touch', drop: 'mana-crystal', hist: 'A banshee wailed on the eve of the royal plague of 691.' },
  { id: 'imp', name: 'Hollow Imp', type: 'Demon', habitat: [3, 4, 6], rarity: 'common', power: 3, lore: 'Minor demons that slip through cracks in the world, tormenting for amusement.', magic: 'Mischief, fire-spit', drop: 'herbs', hist: 'Imps haunt every old cathedral cellar, say priests.' },
  { id: 'pitlord', name: 'Pit Lord', type: 'Demon', habitat: [4, 3], rarity: 'rare', power: 8, lore: 'A great demon bound by pacts that sometimes break.', magic: 'Hellfire, contract-binding', drop: 'forbidden-codex', hist: 'Pit Lords were chained under the Brimstone Treaty of 540.' },
  { id: 'wight', name: 'Barrow Wight', type: 'Undead', habitat: [1, 5, 6], rarity: 'uncommon', power: 5, lore: 'Armored dead who guard the tombs of forgotten chieftains.', magic: 'Life-drain, grave-chill', drop: 'ancient-coin', hist: 'Burial mounds appear on every old map of the north.' },
  { id: 'legion', name: 'Skeleton Legion', type: 'Undead', habitat: [4, 1], rarity: 'rare', power: 7, lore: 'A relic army of Khemri\'s Sunken Kings, still marching.', magic: 'Bone-wall, relentless march', drop: 'sunken-idol', hist: 'The Desert Legion buried a caravan city in 1002.' },
  { id: 'lich', name: 'Lich of the Red Hours', type: 'Undead', habitat: [3, 5], rarity: 'legendary', power: 9, lore: 'A scholar-king who bound his soul to a phylactery.', magic: 'Necromancy, time-rot, forbidden spells', drop: 'forbidden-codex', hist: 'The Lich\'s tower reappears every sixty years.' },
  { id: 'sentinel', name: 'Aurel Sentinel', type: 'Ancient Guardian', habitat: [1, 3, 4], rarity: 'rare', power: 7, lore: 'A stone-and-lightning construct guarding Aurel vaults.', magic: 'Lightning pulse, unyielding frame', drop: 'ancient-coin', hist: 'Sentinels awaken when ruins are disturbed.' },
  { id: 'warden', name: 'Sunken Warden', type: 'Ancient Guardian', habitat: [0, 6], rarity: 'rare', power: 7, lore: 'Jade-masked drowned guardians of Khemri\'s underwater halls.', magic: 'Drowning curse, tidal command', drop: 'sunken-idol', hist: 'Pearl-divers whisper warnings of the masks.' },
  { id: 'gryphon', name: 'Storm Gryphon', type: 'Mythical Beast', habitat: [3, 1], rarity: 'uncommon', power: 5, lore: 'Noble sky-hunters, sacred to many human knights.', magic: 'Storm cry, flight', drop: 'herbs', hist: 'A gryphon-rider saved Valenmere in 612.' },
  { id: 'basilisk', name: 'Basilisk', type: 'Mythical Beast', habitat: [4, 6], rarity: 'rare', power: 7, lore: 'A serpent whose gaze turns flesh to stone.', magic: 'Petrifying gaze, venom', drop: 'mana-crystal', hist: 'Three adventurer guilds dissolved after a basilisk hunt.' },
  { id: 'hydra', name: 'Marsh Hydra', type: 'Mythical Beast', habitat: [6, 2], rarity: 'rare', power: 8, lore: 'A many-headed beast that regrows what is severed.', magic: 'Regrowth, acid spit', drop: 'dragon-scale', hist: 'Hydra-slayer is a title almost no one has earned twice.' },
  { id: 'kirin', name: 'Dawn Kirin', type: 'Mythical Beast', habitat: [2, 1], rarity: 'legendary', power: 6, lore: 'A radiant, gentle stag-spirit that appears when the world turns.', magic: 'Healing radiance, omen-sight', drop: 'sun-amulet', hist: 'A kirin was seen on the day the Concord was signed.' },
];

export const LAWS = [
  'Conscription of able-bodied men in wartime', 'Free trade along the royal roads', 'Guild charters protect craftsmen', 'Licensing of all magic users', 'Ban on blood and void magic', 'Right of sanctuary in temples',
  'Primogeniture inheritance', 'Elective succession by council', 'Sumptuary laws govern dress by rank', 'A tithe to the temple', 'Blood-price justice for crimes', 'Debt-bondage abolished', 'Monster-bounties paid by the crown', 'Beastfolk equal-rights decree',
  'Open academies for commoners', 'Duelling is lawful for nobles', 'Heavy tolls on foreign merchants', 'Mandatory military service for nobility', 'Weapons banned within city walls', 'Public granaries stocked against famine',
];
export const FACTIONS = ['Merchant League', 'Old Nobility', 'Temple Synod', 'Mage Conclave', 'Military Command', 'Commoners\' Assembly', 'Guild Alliance', 'Border Lords', 'Scholars\' Circle', 'Hidden Cults'];
export const WAR_CAUSES = ['a disputed border valley', 'insults to the crown at a royal wedding', 'raiding along the frontier', 'control of the spice routes', 'a succession claim', 'religious schism', 'an assassination blamed on a rival', 'rights to a mana-rich mine', 'a broken treaty', 'tribute that went unpaid'];
export const DISCOVERIES = [
  '{k}\'s scholars published the first accurate star-charts of the southern sky.', '{k}\'s alchemists perfected a fever-curing tincture, saving thousands.', 'Smiths of {k} unveiled a new tempered steel.', 'An archive beneath {k} revealed a lost chapter of the Aurel annals.',
  '{k} opened a new academy of natural philosophy.', 'Mages of {k} stabilized a ley-line, easing crop failures.', 'Engineers of {k} completed a great aqueduct.', 'Navigators of {k} charted a safer sea route.',
];
export const CULTURE_EVENTS = [
  '{k} celebrated a golden age festival lasting a fortnight.', 'A beloved poet of {k} wrote an epic that is still recited.', '{k} adopted a new fashion that spread across the continent.', 'A grand cathedral was consecrated in {k}.',
  'Bards of {k} began a tradition of storytelling contests.', '{k} hosted a tournament of champions, drawing visitors from afar.', 'A school of painting flourished in {k}.',
];
export const ANCIENT_HISTORY = [
  [-5000, 'The First Song: the gods sang Etheria into being.'],
  [-4000, 'The Vael\'thar Concord rose among the elder elves, binding starlight into law.'],
  [-3500, 'The Drukhar Deepkings carved the first hall-cities beneath Mount Khazrum.'],
  [-3000, 'The Aurel Empire raised sky-cities across Aurelheim.'],
  [-2500, 'The Sunken Kings of Khemri built their jade tombs in the river-lands of Soluneth.'],
  [-2000, 'The Sundering: a cataclysm of sky-fire shattered continents, drowning Khemri and felling the Aurel sky-cities.'],
  [-1800, 'The Silent Hours vanished in a single night; clocks across the world stopped for a heartbeat.'],
  [-1000, 'Humans, Orcs and Beastfolk began founding the first kingdoms in the wake of the elder races.'],
  [-500, 'The Brimstone Treaty bound the Pit Lords beneath the world.'],
  [-1, 'The Dawn Covenant was signed; the calendar of Etheria began at the Year of the Dawn (YD 0).'],
] as [number, string][];
export const AMBITIONS = ['to restore their family\'s fortunes', 'to become a master of their craft', 'to see every kingdom of Etheria', 'to win a crown', 'to uncover the secrets of the ancients', 'to protect their kin', 'to amass a legendary hoard', 'to be remembered in song', 'to heal the sick', 'to find true love', 'to master the arcane', 'to serve their god', 'to avenge an old wrong', 'to keep the peace'];
export const FARE_LOGS = ['A quiet year passed.', 'The seasons turned without incident.', 'Life kept to its familiar rhythm.', 'The year slipped by in work and small joys.'];
