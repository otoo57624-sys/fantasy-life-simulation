// Core type definitions for ETHERIA. Pure data — no logic.
export const ATTRS = ['intelligence', 'strength', 'agility', 'wisdom', 'charisma', 'creativity', 'discipline', 'luck', 'leadership', 'magicPotential'] as const;
export type AttrId = (typeof ATTRS)[number];
export const TRAITS = ['brave', 'curious', 'ambitious', 'kind', 'ruthless', 'intelligent', 'greedy', 'loyal', 'cautious', 'charismatic', 'rebellious', 'disciplined', 'compassionate', 'arrogant', 'mysterious'] as const;
export type TraitId = (typeof TRAITS)[number];
export const SCHOOLS = ['fire', 'water', 'wind', 'earth', 'lightning', 'ice', 'light', 'darkness', 'nature', 'blood', 'spirit', 'time', 'space', 'void', 'ancient'] as const;
export type SchoolId = (typeof SCHOOLS)[number];
export const RACES = ['human', 'highElf', 'woodElf', 'darkElf', 'dwarf', 'beastfolk', 'dragonkin', 'demon', 'celestial', 'halfling', 'orc', 'ancient'] as const;
export type RaceId = (typeof RACES)[number];
export const SKILLS = ['combat', 'diplomacy', 'scholarship', 'craft', 'stealth', 'commerce', 'medicine', 'survival', 'arcana', 'faith', 'command'] as const;
export type SkillId = (typeof SKILLS)[number];
export const CLASSES = ['outcast', 'peasant', 'commoner', 'artisan', 'merchant', 'gentry', 'noble', 'royal'] as const;
export type SocialClass = (typeof CLASSES)[number];
export const STAGES = ['Infancy', 'Childhood', 'Adolescence', 'Young Adulthood', 'Adulthood', 'Middle Age', 'Old Age'] as const;
export type LifeStage = (typeof STAGES)[number];
export const EDU_IDS = ['none', 'village', 'royal', 'magic', 'military', 'religious', 'tutor', 'guild', 'independent'] as const;
export type EduId = (typeof EDU_IDS)[number];
export const CAREER_IDS = ['none', 'farmer', 'merchant', 'blacksmith', 'carpenter', 'alchemist', 'healer', 'scholar', 'mage', 'knight', 'soldier', 'royalGuard', 'adventurer', 'guildMember', 'guildMaster', 'noble', 'diplomat', 'general', 'priest', 'advisor', 'king', 'queen', 'emperor', 'explorer', 'assassin', 'hero'] as const;
export type CareerId = (typeof CAREER_IDS)[number];
export type Gender = 'male' | 'female' | 'androgynous';
export type Government = 'monarchy' | 'empire' | 'republic' | 'theocracy' | 'oligarchy' | 'tribal' | 'magocracy' | 'citystate';
export type ItemCat = 'weapon' | 'armor' | 'clothing' | 'potion' | 'material' | 'book' | 'artifact' | 'collectible' | 'quest';
export type RelKind = 'father' | 'mother' | 'sibling' | 'friend' | 'rival' | 'mentor' | 'teacher' | 'spouse' | 'child' | 'relative' | 'ally' | 'lover' | 'student' | 'companion';
export type FeatureKind = 'ruin' | 'forest' | 'mountain' | 'desert' | 'island' | 'underground' | 'danger';
export type EventCat = 'Birth' | 'Childhood' | 'Education' | 'Friendship' | 'Family' | 'Romance' | 'Career' | 'Magic' | 'Adventure' | 'Politics' | 'Religion' | 'Economics' | 'Conflict' | 'History' | 'Discovery' | 'Dilemma' | 'Old Age' | 'Legacy';

export interface Look { skin: number; hair: number; eyes: number; style: number }

export interface Relation {
  npcId: number;
  kind: RelKind;
  trust: number; affection: number; respect: number; familiarity: number; conflict: number;
  since: number;
}

export interface ItemStack { id: string; qty: number; equipped?: boolean }
export interface Property { id: string; kind: 'cottage' | 'house' | 'shop' | 'manor' | 'estate'; name: string; value: number; kingdomId: number; settlementId: number }
export interface LogEntry { year: number; text: string; kind: 'life' | 'family' | 'career' | 'magic' | 'adventure' | 'world' | 'money' | 'health' | 'social' | 'edu' | 'legacy'; sig?: number }
export interface Quest { id: string; kind: 'hunt' | 'relic' | 'explore' | 'escort' | 'scholar'; title: string; desc: string; monsterId?: string; featureId?: number; difficulty: number; reward: number; rep: number; giver: string; expires: number }

export interface Life {
  health: number; mana: number; happiness: number;
  copper: number; reputation: number; fame: number; infamy: number;
  skills: Record<SkillId, number>;
  edu: { path: EduId; years: number; completed: EduId[]; level: number; school: string };
  careerXp: number; careerYears: number;
  careerLog: { career: CareerId; from: number; to: number | null; peak: number }[];
  magic: { control: number; mastery: Record<SchoolId, number>; spells: Record<string, number>; forbidden: number; corruption: number; awakened: boolean; rare: string[]; institution: string | null };
  inventory: ItemStack[]; property: Property[];
  lifestyle: number; // 0 frugal..3 lavish
  housing: 'family' | 'room' | 'rented' | 'owned';
  focus: 'balanced' | 'study' | 'train' | 'magic' | 'work' | 'social' | 'rest' | 'adventure';
  flags: Record<string, number>;
  cooldowns: Record<string, number>;
  relations: Relation[];
  log: LogEntry[];
  feats: string[];
  discovered: number[]; // feature ids
  encountered: string[]; // monsters
  quests: Quest[]; board: Quest[]; boardYear: number;
  guild: { name: string; rank: number } | null;
  titles: string[];
  ap: number;
  expedition: number; // year of last expedition
  kills: number; expeditions: number; deathCause?: string;
}

export interface Person {
  id: number; first: string; last: string; race: RaceId; mixed?: RaceId; gender: Gender;
  birthYear: number; deathYear: number | null; deathCause?: string;
  kingdomId: number; settlementId: number; cls: SocialClass;
  traits: TraitId[]; attrs: Record<AttrId, number>;
  school: SchoolId | null; affinity: number; bloodline?: string; rare: string[];
  careerId: CareerId; careerLevel: number; copper: number;
  fatherId: number | null; motherId: number | null; spouseId: number | null; exSpouses: number[]; childIds: number[];
  ambition: string; look: Look; notable?: boolean; royalOf?: number; title?: string; edu: EduId;
  pot?: Record<AttrId, number>;
  life?: Life;
}

export interface Continent { id: number; name: string; cx: number; cy: number; r: number; desc: string; culture: string }
export interface Flag { pattern: number; c1: string; c2: string; symbol: number }
export interface Kingdom {
  id: number; name: string; continent: number; kind: 'kingdom' | 'empire' | 'citystate';
  government: Government; rulerId: number | null; dynasty: string; heirId: number | null;
  rulerLog: { name: string; title: string; from: number; to: number | null; note: string }[];
  royalIds: number[];
  pop: number; wealth: number; military: number; stability: number; reputation: number; magicLevel: number;
  culture: string; religion: string; laws: string[]; tax: number;
  capitalId: number; founded: number; story: string; color: string; flag: Flag;
  factions: { name: string; power: number; stance: string }[];
  crisis: { kind: 'famine' | 'plague' | 'rebellion' | 'disaster' | 'succession' | 'prosperity' | 'war'; until: number } | null;
  tradePartners: number[]; neighbors: number[]; alive: boolean; cx: number; cy: number; cells: number; mainRace: RaceId;
}
export interface Settlement { id: number; name: string; kind: 'capital' | 'city' | 'town' | 'village'; kingdomId: number; x: number; y: number; pop: number }
export interface Feature { id: number; name: string; kind: FeatureKind; x: number; y: number; desc: string; danger: number; civ?: string; explored: number; kingdomId: number }
export interface War { id: number; a: number; b: number; start: number; cause: string; score: number }
export interface Market { index: Record<ItemCat, number>; inflation: number }
export interface World {
  W: number; H: number; terrain: number[]; owner: number[]; cont: number[];
  continents: Continent[]; kingdoms: Kingdom[]; settlements: Settlement[]; features: Feature[];
  wars: War[]; alliances: [number, number][]; opinion: number[][]; market: Market;
  magicEra: number; nextWarId: number;
}
export interface HistoryEntry { id: number; year: number; text: string; kind: 'kingdom' | 'war' | 'peace' | 'ruler' | 'discovery' | 'magic' | 'disaster' | 'player' | 'culture' | 'economy' | 'legend' | 'alliance'; kingdomId?: number; sig: number; player?: boolean }

export interface PendingEvent {
  tplId: string; title: string; text: string; cat: EventCat; npcId: number | null; year: number;
  choices: { label: string; hint?: string; disabled?: string | null; chance?: number | null }[];
  extra?: Record<string, number | string>;
}
export interface ResultCard { title: string; text: string; deltas: string[]; cat: EventCat | 'Action' }
export interface LifeSummary {
  personId: number; name: string; race: RaceId; birthYear: number; deathYear: number; age: number; cause: string;
  ending: string; endingText: string; career: CareerId; careerTitle: string; peakTitle: string; kingdom: string;
  feats: string[]; spouse: string[]; children: string[]; fame: number; wealth: number; achievements: string[];
  contributions: string[]; relationsTop: string[]; generation: number; successors: number[];
}
export interface GameState {
  version: number; slotId: string; name: string; seed: number; rng: number; year: number; startYear: number;
  world: World; people: Record<number, Person>; nextId: number; playerId: number; lineage: number[];
  pastLives: LifeSummary[]; history: HistoryEntry[]; nextHist: number; achievements: Record<string, number>; endingsSeen: string[];
  pending: PendingEvent | null; result: ResultCard | null; deathSummary: LifeSummary | null;
  dynasty: { name: string; rep: number; generations: number; heirlooms: ItemStack[]; origin: string };
  notes: string[]; created: number;
}
export interface Mods { [k: string]: number }
