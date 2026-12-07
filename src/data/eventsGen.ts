// Event library part C: expandable families generated from data tables
// (career situations, school-specific magic, monster encounters, race culture, faiths, locations, ambient life).
import { CAREERS } from './careers';
import { ITEM_BY_ID } from './items';
import { MONSTERS, RELIGIONS } from './lore';
import { SCHOOL_DEFS } from './magic';
import { RACE_DEFS } from './races';
import { enroll as _enroll } from '../engine/career';
import { flag, type Ctx, type EventTemplate, type Fx, type StatKey } from '../engine/effects';
import { ev, F } from '../engine/eventKit';
import { addItem } from '../engine/inventory';
import { atWar } from '../engine/lifecycle';
import { clamp } from '../engine/rng';
import type { AttrId, CareerId, RaceId, SchoolId } from '../engine/types';

void _enroll;
// ----------------------------------------------------------------- careers
type CE = [string, string, string, string, string, StatKey, number];
const CAREER_SCENES: Partial<Record<CareerId, CE[]>> = {
  farmer: [
    ['The Blight Fields', 'A pale blight creeps through the neighboring rye. Your field is next unless something is done.', 'Burn a firebreak and dose the soil with ash', 'The blight stops at your firebreak. Neighbors ask how.', 'The wind shifts and the blight leaps the break.', 'survival', 28],
    ['The Landlord\'s Terms', 'The steward of the estate raises the tenancy rents again, and the village is muttering.', 'Negotiate a new lease on behalf of the village', 'The steward relents and the village names you its voice.', 'The steward has you struck from the tenancy list.', 'diplomacy', 32],
    ['A Strange Harvest', 'Your best field produces golden, humming wheat that no one can explain.', 'Sell it to the temple granary', 'The temple pays dearly and you gain a reputation.', 'The wheat rots overnight; whatever it was, it is gone.', 'luck', 40],
  ],
  merchant: [
    ['The Rival Stall', 'A rival merchant undercuts your prices in the market, and he knows you can\'t match him.', 'Outsmart him with a clever bundle deal', 'Your bundle wins over the market crowd and your rival folds.', 'Your scheme backfires; you sell at a loss.', 'commerce', 34],
    ['The Spice Contract', 'A foreign trader offers a monopoly on a rare spice, if you can raise the funds by week\'s end.', 'Raise capital from three money lenders', 'The contract is yours and the spice sells like gold.', 'You fall short; the contract goes to another house.', 'diplomacy', 38],
    ['Counterfeit Coin', 'You find one of your largest customers has been paying in counterfeit silver.', 'Confront the customer publicly', 'Your honesty and nerve earn the town\'s respect.', 'The customer denies it and spreads rumors about you.', 'charisma', 40],
  ],
  blacksmith: [
    ['The Masterwork', 'A knight asks for a blade that will be remembered, but the steel is poor.', 'Fold the steel a hundred times and work through the night', 'The blade is a masterwork. The knight weeps.', 'The blade shatters in the quench.', 'craft', 42],
    ['Fire in the Forge', 'A chimney fire threatens the smithy row. The whole street may burn.', 'Fight the fire with water brigades', 'You save the row and become a street hero.', 'You save little and are burned.', 'strength', 36],
    ['The Dwarven Visitor', 'A dwarven runesmith visits and watches your work with a critical eye.', 'Ask them to critique your technique', 'They teach you a secret of quenching.', 'They sniff and leave without a word.', 'discipline', 30],
  ],
  carpenter: [
    ['The Great Hall', 'The lord wants a new great hall built in a season, an impossible timeline.', 'Plan and run the building crews', 'The hall rises in time and your name is carved on its lintel.', 'The roof sags; reputations suffer.', 'craft', 40],
    ['The Rotting Beam', 'You notice a key beam in a tavern is rotten. The owner won\'t listen.', 'Insist and prove it with a hammer', 'You prove it, he pays, a disaster is averted.', 'He throws you out. Two days later, the ceiling falls.', 'charisma', 28],
    ['Ship\'s Timber', 'A shipwright needs curved timbers for a new vessel.', 'Source and shape the keel yourself', 'The ship is launched with your keel.', 'The timber warps in drying.', 'craft', 36],
  ],
  alchemist: [
    ['The Transmutation', 'Your experiment is on the verge of success, but the reagents are unstable.', 'Complete the great work', 'A sparkling success; the guild is astonished.', 'The mixture explodes in a rainbow of smoke.', 'scholar', 44],
    ['The Plague Cure', 'A fever sweeps the quarter. Your notes suggest a possible antidote.', 'Brew it in bulk and distribute', 'Lives are saved and your name is blessed.', 'The batch is wrong; people suffer.', 'medicine', 40],
    ['A Patron\'s Request', 'A noble offers gold for a "private" potion, no questions asked.', 'Brew it (and ask questions anyway)', 'You learn something that serves you later.', 'The potion is used for something terrible.', 'intelligence', 34],
  ],
  healer: [
    ['The Night Fever', 'A child lies burning with fever and the parents are desperate.', 'Stay by the bedside all night', 'By dawn the fever breaks and the village hails you.', 'You do all you can, but it is not enough.', 'medicine', 36],
    ['A Wounded Soldier', 'A wounded soldier from the enemy side is brought to you.', 'Treat him regardless of banner', 'Both armies hear of your mercy.', 'He recovers and curses you, then flees.', 'wisdom', 30],
    ['The Epidemic Quarter', 'The sick are sequestered in a quarter no one wants to enter.', 'Work in the quarantine ward', 'You save dozens and gain a saintly name.', 'You fall ill and barely recover.', 'discipline', 38],
  ],
  scholar: [
    ['The Disputed Thesis', 'Your latest thesis angers the old guard at the academy.', 'Defend it in public disputation', 'You win the debate and the academy changes its mind.', 'You are humiliated.', 'scholar', 42],
    ['The Lost Library', 'A rumor places a lost library under the old cathedral.', 'Lead a dig to the cathedral cellar', 'You find a hidden scriptorium.', 'The cellar is flooded and empty.', 'intelligence', 40],
    ['The Patron\'s Commission', 'A duke offers funding for a history of his house — with approved conclusions.', 'Write the truth anyway', 'The duke respects honesty. Your book is a classic.', 'The duke withdraws funding.', 'wisdom', 38],
  ],
  mage: [
    ['The Rift', 'A rift of raw wild magic opens near your lodgings, drawing creatures from the Void.', 'Seal it with a weaving of your own', 'You seal the rift and are thanked by the whole district.', 'The rift lashes out; you barely survive.', 'magic', 48],
    ['The Spell Contest', 'The guild sponsors a spell-crafting competition.', 'Enter your most original spell', 'Your spell wins the grand prize.', 'The spell fizzles on stage.', 'creativity', 40],
    ['The Haunted Manor', 'A manor is haunted by something that outlasted two exorcists.', 'Take the commission and face the spirit', 'You free the spirit and collect a fee.', 'The spirit overwhelms you.', 'magic', 42],
  ],
  knight: [
    ['The Oath Tested', 'Your liege commands something that conflicts with your oath.', 'Speak your conscience to your liege', 'Your liege respects your honesty. You are promoted.', 'You are stripped of command for a season.', 'charisma', 40],
    ['The Joust of Honor', 'A visiting champion insults your lord\'s house.', 'Challenge him to a formal joust', 'You unhorse him and win renown.', 'You are unhorsed and bruised.', 'power', 42],
    ['The Besieged Village', 'A village is besieged by brigands.', 'Ride out with your lance', 'You break the siege.', 'The brigands outnumber you.', 'power', 38],
  ],
  soldier: [
    ['The Night Watch', 'Your watch hears noises beyond the palisade at midnight.', 'Lead a sortie into the dark', 'You catch a raiding band unaware.', 'It is an ambush, and you are wounded.', 'agility', 34],
    ['The Hard March', 'The column is ordered across the mountains in winter.', 'Keep the squad moving through the storm', 'Your squad arrives intact; your captain takes note.', 'Frostbite takes a toll.', 'discipline', 36],
    ['The Mutinous Barracks', 'Unpaid soldiers murmur of mutiny.', 'Speak to the men and calm them', 'You avert a mutiny and are promoted.', 'The speech falls flat; blows are exchanged.', 'leadership', 40],
  ],
  royalGuard: [
    ['The Poisoned Cup', 'A taster collapses; the cup was meant for the sovereign.', 'Hunt the poisoner through the palace', 'You catch the culprit.', 'The trail goes cold and you are blamed.', 'intelligence', 42],
    ['The Midnight Intruder', 'An intruder is spotted on the roof of the royal wing.', 'Pursue him over the rooftops', 'You capture the intruder.', 'You fall and he escapes.', 'agility', 40],
    ['Ceremonial Duty', 'A foreign envoy tests the guard\'s discipline with provocation.', 'Stand like stone', 'The envoy leaves impressed.', 'You flinch and the court titters.', 'discipline', 38],
  ],
  adventurer: [
    ['The Goblin Warren', 'Your party tracks a goblin tribe to a collapsed mine.', 'Storm the warren', 'You clear it and take the tribe\'s hoard.', 'The goblins are many; you retreat bloodied.', 'power', 34],
    ['The Rival Party', 'A rival party races you to the same ruin.', 'Take the shortcut through the gorge', 'You beat them to it and take the prize.', 'The gorge is treacherous.', 'agility', 38],
    ['A Dragon\'s Shadow', 'A wyvern has been hunting herds near the guildhall.', 'Take the contract', 'You drive off the beast and become a local legend.', 'The wyvern nearly kills you.', 'power', 46],
  ],
  guildMember: [
    ['The Guild Audit', 'The guild council audits your accounts.', 'Present your books in full', 'The council praises your records.', 'A discrepancy brings a fine.', 'discipline', 30],
    ['A Charter Dispute', 'Another guild contests your charter rights.', 'Argue the case before the city', 'You win the case.', 'The case is lost.', 'diplomacy', 38],
    ['The Apprentice Strike', 'The apprentices walk out over long hours.', 'Mediate a settlement', 'The strike ends with fair terms.', 'Both sides resent you.', 'charisma', 36],
  ],
  guildMaster: [
    ['The Council Vote', 'The city council is voting on tolls that could ruin your guild.', 'Lobby the council members', 'The tolls are rejected.', 'The tolls pass.', 'diplomacy', 46],
    ['A Rival Guild', 'A rival guild poaches your best members.', 'Offer better terms and loyalty bonds', 'You win them back with interest.', 'You lose several key members.', 'leadership', 42],
    ['The Guild Festival', 'You are tasked with hosting the guilds\' annual festival.', 'Make it a legendary feast', 'The festival is remembered for years.', 'It is a costly flop.', 'creativity', 40],
  ],
  noble: [
    ['A Political Marriage', 'A marriage is proposed between your house and a rival.', 'Negotiate favorable terms', 'The alliance strengthens your house.', 'The negotiations collapse.', 'diplomacy', 40],
    ['The Peasant\'s Complaint', 'A peasant brings a grievance against your steward.', 'Hear it publicly and judge fairly', 'Your fairness is noted across the shire.', 'Your judgment angers someone powerful.', 'wisdom', 36],
    ['The Hunt', 'The ruler invites you on a royal hunt where deals are brokered.', 'Impress the ruler', 'You earn the ruler\'s favor.', 'You are thrown from your horse.', 'agility', 36],
  ],
  diplomat: [
    ['The Border Incident', 'A border incident threatens war between two realms.', 'Mediate in the field', 'A treaty is signed. Blood is spared.', 'Talks collapse in recriminations.', 'diplomacy', 46],
    ['The Foreign Banquet', 'A foreign court uses a banquet to test your wits.', 'Parry every barbed question', 'The court is dazzled.', 'You are outmaneuvered.', 'charisma', 40],
    ['The Secret Dispatch', 'You hold a dispatch that could embarrass a friend.', 'Deliver it honestly', 'Honesty builds your name.', 'The friend never forgives you.', 'wisdom', 34],
  ],
  general: [
    ['The Siege', 'You are ordered to take a fortress with too few men.', 'Starve them out and use cunning', 'The fortress falls with few losses.', 'The siege drags on and morale ebbs.', 'command', 50],
    ['The Council of War', 'The king\'s council overrules your battle plan.', 'Argue your plan with data', 'The council yields; the plan works.', 'You are overruled; the plan fails.', 'diplomacy', 42],
    ['The Veterans\' Pay', 'Your veterans demand their back pay.', 'Pledge your own funds', 'They follow you to hell and back.', 'You are poorer.', 'leadership', 38],
  ],
  priest: [
    ['A Haunted Chapel', 'A chapel is haunted by a restless spirit.', 'Perform the rite of settling', 'The spirit departs in peace.', 'The rite fails.', 'faith', 38],
    ['The Sermon', 'The faithful are restless after a hard winter.', 'Preach to lift the congregation', 'You inspire the town.', 'The sermon falls flat.', 'charisma', 36],
    ['The Heretic', 'A heretic stands accused. The bishop wants him silenced.', 'Defend his right to speak', 'Your mercy earns respect, and trouble.', 'The bishop is displeased.', 'wisdom', 40],
  ],
  advisor: [
    ['The Treasury Crisis', 'The treasury is nearly empty and war looms.', 'Draft a bold fiscal reform', 'The reform works. The kingdom prospers.', 'The reform is unpopular.', 'intelligence', 48],
    ['A Whispered Rumor', 'You hear a rumor that threatens the ruler.', 'Trace it to its source', 'You uncover a plot and defuse it.', 'The trail leads nowhere.', 'wisdom', 44],
    ['The Foreign Envoy', 'An envoy offers a secret alliance.', 'Negotiate behind closed doors', 'The alliance is signed.', 'The envoy turns out to be a spy.', 'diplomacy', 46],
  ],
  explorer: [
    ['The Uncharted Coast', 'A fog-wrapped coast appears on no map.', 'Land and chart it', 'You chart a new coast; the guild pays well.', 'The landing is perilous.', 'survival', 38],
    ['The Frozen Pass', 'A mountain pass is said to lead to a lost valley.', 'Cross the pass', 'You discover a hidden valley.', 'An avalanche forces you back.', 'strength', 40],
    ['The Jungle Fever', 'A fever sweeps your expedition.', 'Lead them out through the swamp', 'You bring everyone home.', 'Several fall sick.', 'discipline', 38],
  ],
  assassin: [
    ['A Contract (Fiction)', 'A shadowy patron offers a contract that would be your masterwork.', 'Plan the infiltration', 'The job is done cleanly; your reputation in the underworld grows.', 'The plan goes awry and you flee.', 'stealth', 46],
    ['The Double Cross', 'You suspect your contact has sold you out.', 'Turn the tables', 'You snare the traitor.', 'You walk into a trap.', 'intelligence', 42],
    ['The Rooftop Chase', 'City guards have your scent.', 'Lose them across the rooftops', 'You vanish into the night.', 'A fall wounds you.', 'agility', 40],
  ],
  hero: [
    ['The Call of the Realm', 'The realm\'s most desperate hour comes and every eye turns to you.', 'Answer the call', 'Your deeds add another chapter to the legend.', 'The task is too great, and you carry the scars.', 'power', 55],
    ['The Bard\'s Request', 'A bard wishes to write your life in song.', 'Tell the truth, flaws and all', 'The song is a treasured classic.', 'The song makes you a figure of ridicule.', 'charisma', 40],
    ['The Rival Champion', 'A young champion challenges your title.', 'Accept, with grace', 'You win without humiliating them.', 'You lose and learn.', 'power', 50],
  ],
};
const MARTIAL: CareerId[] = ['knight', 'soldier', 'royalGuard', 'adventurer', 'general', 'hero', 'assassin', 'explorer'];
export function careerEvents(): EventTemplate[] {
  const out: EventTemplate[] = [];
  for (const [cid, scenes] of Object.entries(CAREER_SCENES) as [CareerId, CE[]][]) {
    scenes.forEach(([title, scene, bold, good, bad, stat, dc], i) => {
      const martial = MARTIAL.includes(cid);
      out.push(ev({
        id: `career-${cid}-${i + 1}`, cat: 'Career', title, minAge: CAREERS[cid].minAge, weight: 7, cooldown: 12, when: (c) => c.p.careerId === cid,
        text: scene,
        choices: [
          { label: bold, stat: { k: stat, dc }, ok: F(good, { careerXp: 40 + Math.round(dc / 2), rep: 3, fame: martial ? 2 : 1, copper: 2500 + dc * 120, skills: { [CAREERS[cid].primary]: 3 } }), fail: F(bad, { careerXp: 6, happiness: -3, rep: -1, health: martial ? -12 : 0 }) },
          { label: 'Play it safe', ok: F('You take the cautious road. Small gains, no regrets.', { careerXp: 14, attrs: { discipline: 1 } }) },
        ],
      }));
    });
  }
  return out;
}

// ----------------------------------------------------------------- magic schools
type ME = [SchoolId, string, string, string, string, string];
const SCHOOL_SCENES: ME[] = [
  ['fire', 'The Forge-Fire Trial', 'The masters of the fire-halls light a bonfire taller than a house and ask you to hold it without burning the hall.', 'Hold the blaze', 'The fire bows to your will, flickering at your fingertips.', 'The fire slips and singes the rafters.'],
  ['fire', 'A Village Aflame', 'A thatch roof is ablaze in the dry season; the flames leap house to house.', 'Draw the flames into yourself', 'You absorb the flames; the village is saved.', 'The flames flare and you pay the price in burns.'],
  ['water', 'The Rising Flood', 'The river is cresting. A single levee holds back the lower town.', 'Command the water to ebb', 'The river obeys, and the town cheers.', 'The levee gives and you are swept along.'],
  ['water', 'The Healer\'s Spring', 'A dry holy spring has failed. The temple begs for a miracle.', 'Call the water back', 'The spring returns, clear as glass.', 'The water returns muddy and sour.'],
  ['wind', 'The Storm Ship', 'A storm-tossed ship is drifting toward the rocks.', 'Shape the gale to guide the ship', 'The ship slips past the rocks.', 'The gale claims the mast.'],
  ['wind', 'Whisper on the Wind', 'You hear a distant voice on the breeze, a warning from afar.', 'Follow the whisper', 'The voice leads you to a hidden cache.', 'The wind leads you in circles.'],
  ['earth', 'The Collapsing Mine', 'Miners are trapped behind a cave-in.', 'Shift the rock with your will', 'You open a passage and save the miners.', 'The rock settles dangerously.'],
  ['earth', 'The Stone Remembers', 'An old wall hums when you touch it; it holds a memory of the builders.', 'Listen to the stone', 'You glimpse the builders\' hands at work.', 'The vision dissolves into noise.'],
  ['lightning', 'The Thunderhead', 'A storm gathers over the town; you feel it in your teeth.', 'Call the lightning to a rod', 'The bolt strikes true and the storm passes.', 'The bolt lashes the market square.'],
  ['lightning', 'The Quick-Thought Duel', 'A rival mage challenges you to a contest of reflexes.', 'Match their speed spell for spell', 'You win with a flash.', 'You are outpaced.'],
  ['ice', 'The Frozen Lake', 'A child has fallen through the ice.', 'Freeze a path across', 'The ice thickens and you pull the child out.', 'The ice shatters and you lose precious seconds.'],
  ['ice', 'The Northern Ward', 'A northern village is hit by a killing frost.', 'Take the frost into yourself', 'You tame the frost and the village lives.', 'You are frozen to the bone.'],
  ['light', 'The Dark Cellar', 'A cellar full of old dread. Something whimpers within.', 'Fill it with light', 'The light reveals a frightened child, not a monster.', 'The light flares into blindness.'],
  ['light', 'The Truthsight Trial', 'A court asks you to expose a liar with your gift.', 'Cast truthsight', 'The liar is exposed.', 'Your sight shows false shadows.'],
  ['darkness', 'The Midnight Alley', 'Thugs corner you in a dead end.', 'Draw the shadows around you', 'You vanish and escape.', 'The shadows rebel and the thugs find you.'],
  ['darkness', 'A Fear Unmasked', 'Your gift whispers fear. A frightened mob blames you.', 'Calm the mob with a shadow of comfort', 'The mob disperses.', 'The mob grows more afraid.'],
  ['nature', 'The Withering Orchard', 'An orchard is dying by blight.', 'Coax the trees back to life', 'The orchard blossoms out of season.', 'The roots refuse the call.'],
  ['nature', 'A Beast at the Door', 'A great wolf stands on your threshold, bristling.', 'Speak to it with your gift', 'The wolf lowers its head and becomes a guardian.', 'The wolf bites before backing off.'],
  ['blood', 'A Pact of Blood', 'A dying soldier asks you to carry his life-force to his family.', 'Perform the blood rite', 'The rite succeeds and his family is blessed.', 'The rite costs you dearly.'],
  ['blood', 'The Thirsting Gift', 'Your gift hungers; you feel it gnaw.', 'Sate it with your own blood', 'You grow stronger, and warier.', 'You lose too much and faint.'],
  ['spirit', 'The Weeping Ghost', 'A ghost haunts the well, forever repeating her last words.', 'Guide her spirit onward', 'The ghost smiles and fades.', 'She screams and flees.'],
  ['spirit', 'Dreamwalking', 'You find yourself in another\'s dream, trapped.', 'Master the dream and wake', 'You wake with new insight.', 'You wake with a splitting headache.'],
  ['time', 'The Stilled Moment', 'A cart is about to crush a child. You feel time hesitate.', 'Stretch the moment', 'You save the child by a heartbeat.', 'Time slips and you lose years of your own.'],
  ['time', 'An Echo of Tomorrow', 'You glimpse an event that has not yet happened.', 'Try to change it', 'You alter the outcome. The future bends.', 'You make it worse.'],
  ['space', 'The Door That Wasn\'t', 'A door appears in a blank wall; space bends around you.', 'Step through', 'You emerge in a hidden treasure room.', 'You emerge in the middle of a river.'],
  ['space', 'The Folded Road', 'The road to your destination stretches far.', 'Fold the distance', 'You arrive early and unruffled.', 'You arrive in the wrong town.'],
  ['void', 'The Whispering Hollow', 'Something calls from the nothing between stars.', 'Listen to the Void', 'You learn a truth no mortal should know.', 'You lose a memory you can\'t recall.'],
  ['void', 'The Hungry Silence', 'A silence spreads in your presence, snuffing candles.', 'Rein it in', 'You master the silence.', 'The silence takes your voice for a season.'],
  ['ancient', 'The Primal Word', 'A syllable rises unbidden to your tongue — a word older than languages.', 'Speak it', 'The air rings. A ruin far away awakens.', 'The word breaks glass for a mile.'],
  ['ancient', 'The Rune Chamber', 'You find a chamber whose runes recognize your blood.', 'Place your hand upon the central rune', 'The chamber opens, revealing a library.', 'The runes drain your strength.'],
];
export function schoolEvents(): EventTemplate[] {
  return SCHOOL_SCENES.map(([school, title, scene, bold, good, bad], i) => ev({
    id: `magic-${school}-${(i % 2) + 1}`, cat: 'Magic', title: `${SCHOOL_DEFS[school].name}: ${title}`, minAge: 12, weight: 5, cooldown: 14, when: (c) => c.p.school === school && c.life.magic.awakened,
    text: scene,
    choices: [
      { label: bold, stat: { k: 'magic', dc: 36 + (SCHOOL_DEFS[school].rarity === 'legendary' ? 10 : 0) }, ok: F(good, { mastery: 5, control: 2, fame: 1, rep: 3, skills: { arcana: 2 } }), fail: F(bad, { health: -7, control: 1, mastery: 1 }) },
      { label: 'Withdraw and study the matter', ok: F('You take notes and learn what you can.', { skills: { arcana: 1, scholarship: 1 }, mastery: 1 }) },
    ],
  }));
}

// ----------------------------------------------------------------- monsters
export function monsterEvents(): EventTemplate[] {
  const w = { common: 6, uncommon: 4, rare: 1.6, legendary: 0.5 };
  return MONSTERS.map((m) => ev({
    id: `mon-${m.id}`, cat: 'Adventure', title: `Encounter: ${m.name}`, minAge: 15, maxAge: 66, weight: w[m.rarity], cooldown: 18, when: (c) => c.life.health > 35,
    text: (c) => `${m.lore} Rumor says one lurks near ${c.s.name}. Tonight, you see evidence yourself: ${m.type === 'Dragon' ? 'burnt fields and a vast shadow' : m.type === 'Undead' ? 'cold mist and the clatter of bones' : 'tracks and terrified livestock'}.`,
    choices: [
      { label: 'Hunt it', stat: { k: 'power', dc: m.power * 7 + 8 }, ok: F(`You defeat the ${m.name}. ${m.hist}`, { fame: m.power * 1.2, rep: m.power, copper: 2000 * m.power, skills: { combat: 2 + m.power / 3 }, health: -5 - m.power }, (c) => { if (!c.life.encountered.includes(m.id)) c.life.encountered.push(m.id); c.life.kills++; c.life.flags['slain_' + m.id] = (c.life.flags['slain_' + m.id] ?? 0) + 1; if (m.type === 'Dragon') c.life.flags.dragonSlain = 1; if (c.r.chance(0.5)) { addItem(c.life, m.drop); return [`Trophy: ${ITEM_BY_ID[m.drop].name}`]; } }), fail: F(`The ${m.name} is far too dangerous. You flee, wounded.`, { health: -10 - m.power * 3, happiness: -5, rep: -2 }, (c) => { if (!c.life.encountered.includes(m.id)) c.life.encountered.push(m.id); }) },
      { label: 'Evade it', stat: { k: 'survival', dc: m.power * 5 + 8 }, ok: F('You slip away and warn the village.', { rep: 2, skills: { survival: 2 } }, (c) => { if (!c.life.encountered.includes(m.id)) c.life.encountered.push(m.id); }), fail: F('It notices you. You run for your life.', { health: -8 - m.power, happiness: -3 }) },
      { label: 'Study its habits for a scholar\'s treatise', stat: { k: 'scholar', dc: m.power * 5 + 10 }, ok: F('Your observations become a treatise, copied by the academy.', { skills: { scholarship: 3 }, fame: 1 + m.power / 3, copper: 1500 * m.power }, (c) => { if (!c.life.encountered.includes(m.id)) c.life.encountered.push(m.id); }), fail: F('You gather little and nearly get eaten.', { health: -6 }) },
    ],
  }));
}

// ----------------------------------------------------------------- race culture
type RE = [RaceId, string, string, string, string, AttrId, string, string, AttrId];
const RACE_SCENES: RE[] = [
  ['human', 'The Hero\'s Spark', 'In a moment of crisis, a stranger\'s life depends on your quick decision.', 'Leap in', 'You act without hesitation. Humanity\'s spark flares.', 'luck', 'Think it through', 'You pause, plan and succeed.', 'wisdom'],
  ['human', 'The Crowded Market', 'The marketplace of your kingdom brims with all the peoples of Etheria.', 'Befriend a stranger of another race', 'A cross-cultural friendship widens your horizon.', 'charisma', 'Trade hard', 'You learn the tricks of the stalls.', 'intelligence'],
  ['highElf', 'The Long Debate', 'A debate has run four hundred years in your house. It is your turn to speak.', 'Speak boldly', 'You add a line to the debate that will be quoted for centuries.', 'intelligence', 'Listen and learn', 'You grow in patience.', 'wisdom'],
  ['highElf', 'Starlight Ritual', 'On the night of the Silver Conjunction, the elders gather to renew their wards.', 'Take part in the ritual', 'The ritual rings through you like a bell.', 'magicPotential', 'Observe from the edge', 'You learn by watching.', 'discipline'],
  ['woodElf', 'The Heartroot Circle', 'The grove\'s elders call you to a circle beneath the oldest tree.', 'Offer your name to the roots', 'The roots wrap round your hands. The forest knows you.', 'wisdom', 'Climb the canopy', 'From above, you see the world.', 'agility'],
  ['woodElf', 'The Forest Mourns', 'A great tree dies, and the grove holds a vigil.', 'Plant a seedling in its honor', 'A seedling takes root. The grove sings.', 'creativity', 'Speak the old verses', 'The old verses fill the night.', 'charisma'],
  ['darkElf', 'The House Intrigue', 'A rival house moves against yours with a cunning gambit.', 'Counter with a deeper plot', 'Your trap springs perfectly.', 'intelligence', 'Withdraw into the shadows', 'You survive to scheme another day.', 'luck'],
  ['darkElf', 'The Surface Journey', 'The council wants an emissary to the sunlit world.', 'Volunteer', 'The light stings but you learn much.', 'charisma', 'Send someone else', 'You stay in the deep.', 'discipline'],
  ['dwarf', 'The Grudge Ledger', 'The clan\'s ledger lists an old grudge against a neighboring hold.', 'Settle it with a duel of craft', 'You craft a masterwork. The grudge is forgiven.', 'discipline', 'Add it to the ledger', 'Tradition holds; the grudge endures.', 'strength'],
  ['dwarf', 'The Deep Vein', 'Miners strike a rich vein of mithril.', 'Lead the delving', 'A fortune in ore, and a legend in the making.', 'strength', 'Calculate the safe depth', 'Your calculations save lives.', 'intelligence'],
  ['beastfolk', 'The Totem Dance', 'Your tribe gathers for the Totem Dance, when the animal-spirit speaks.', 'Dance until the spirit comes', 'The spirit fills you; your senses sharpen.', 'agility', 'Sing the old songs', 'The totem hears you.', 'wisdom'],
  ['beastfolk', 'The Moot of Kin', 'The tribal moot debates whether to trade with the cities.', 'Argue for trade', 'The tribe agrees; prosperity follows.', 'charisma', 'Argue for isolation', 'The tribe keeps its ways.', 'leadership'],
  ['dragonkin', 'The Trial of Flame', 'A coming-of-age trial: walk through the Sacred Fire.', 'Walk through unflinching', 'Your scales gleam. You are a true heir of the wyrms.', 'strength', 'Meditate on your ancestry', 'The old dragon-memory stirs in you.', 'magicPotential'],
  ['dragonkin', 'The Hoard Instinct', 'Your clan elders say a hoard defines a dragonkin\'s worth.', 'Begin your hoard', 'Your first treasures gleam in the dark.', 'luck', 'Reject the hoard-way', 'You choose a different measure of worth.', 'wisdom'],
  ['demon', 'The Contract Offered', 'A mortal offers a bargain: a soul-debt for a favor.', 'Strike a fair bargain', 'You become known for fair, binding dealings.', 'charisma', 'Reject the contract', 'You wonder if you were too hasty.', 'discipline'],
  ['demon', 'The Hollow Court Calls', 'The Hollow Court sends an invitation.', 'Attend and negotiate', 'You gain a patron and a rival.', 'leadership', 'Refuse the call', 'You stay on the surface, free.', 'luck'],
  ['celestial', 'The Choir Calls', 'The celestial choir offers you a place among the Archons\' attendants.', 'Join the choir', 'Your voice joins the chorus; your magic sharpens.', 'wisdom', 'Walk among mortals', 'You find purpose among the living.', 'charisma'],
  ['celestial', 'The Fallen Feather', 'You find a single black feather, the sign of a fallen kin.', 'Seek the fallen', 'You find them, changed but not lost.', 'wisdom', 'Burn the feather', 'You close a door.', 'discipline'],
  ['halfling', 'The Great Feast', 'Your village\'s harvest feast is the finest you remember.', 'Cook the main course', 'The feast is the stuff of legend.', 'creativity', 'Tell the best tale', 'Your tale brings the house down.', 'charisma'],
  ['halfling', 'The Mysterious Ring', 'You find a plain ring in the garden. It makes you very lucky.', 'Wear it for a season', 'Fortune smiles at everything you do.', 'luck', 'Give it to the village elder', 'The elder\'s eyes widen. You are praised.', 'wisdom'],
  ['orc', 'The Clan Trial', 'The warchief calls you to the trial-ring.', 'Fight with honor', 'You win your chief\'s respect.', 'strength', 'Challenge through wit', 'You win with cunning, to everyone\'s surprise.', 'intelligence'],
  ['orc', 'The Outlander Prejudice', 'A merchant spits when you enter his shop.', 'Endure it with grace', 'Your calm earns the crowd\'s respect.', 'discipline', 'Break his stall', 'You are fined, but he will not do it again.', 'strength'],
  ['ancient', 'The Dream of Aurel', 'You dream of a sky-city above an endless sea.', 'Follow the dream', 'The dream reveals a hidden clue to your lineage.', 'magicPotential', 'Wake and write it down', 'The notes become precious to scholars.', 'intelligence'],
  ['ancient', 'The Hunters', 'Cultists hunt you, convinced you are the prophesied one.', 'Face them', 'You turn them aside with a surge of power.', 'magicPotential', 'Vanish and change your name', 'You evade them.', 'luck'],
];
export function raceEvents(): EventTemplate[] {
  return RACE_SCENES.map(([race, title, scene, a, aGood, aAttr, b, bGood, bAttr], i) => ev({
    id: `race-${race}-${(i % 2) + 1}`, cat: 'Family', title: `${RACE_DEFS[race].name}: ${title}`, minAge: 14, weight: 5, cooldown: 25, once: true, when: (c) => c.p.race === race,
    text: scene,
    choices: [
      { label: a, ok: F(aGood, { attrs: { [aAttr]: 2 }, happiness: 3, rep: 2 }) },
      { label: b, ok: F(bGood, { attrs: { [bAttr]: 2 }, happiness: 2 }) },
    ],
  }));
}

// ----------------------------------------------------------------- faith
export function faithEvents(): EventTemplate[] {
  return RELIGIONS.map((r) => ev({
    id: `faith-${r.id}`, cat: 'Religion', title: `${r.name}: A Holy Day`, minAge: 8, weight: 4, cooldown: 12, when: (c) => c.k.religion === r.id,
    text: (c) => `${c.s.name} observes a holy day of ${r.name}. ${r.desc} The tenets are recited: "${r.tenets.join('. ')}."`,
    choices: [
      { label: 'Observe the rites devoutly', ok: F('Calm and meaning settle on you.', { skills: { faith: 3 }, happiness: 4, rep: 1 }) },
      { label: 'Give alms in the god\'s name', when: (c) => c.life.copper >= 1500, why: 'You have little to give.', ok: F('The priests bless your name.', { copper: -1500, rep: 3, skills: { faith: 1 } }) },
      { label: 'Treat the day as a mere holiday', ok: F('Food, drink and gossip. No harm done.', { happiness: 3 }) },
    ],
  }));
}

// ----------------------------------------------------------------- locations & misc
export function locationEvents(): EventTemplate[] {
  const kinds: [string, string, string, string][] = [
    ['ruin', 'A Ruin Whispered Of', 'A traveller drinks too much and talks of a ruin where the walls still hum with Aurel lightning.', 'Mark the place on your map'],
    ['forest', 'A Grove That Remembers', 'Hunters speak of a forest where the trees speak and wisps lead travelers astray.', 'Find the forest\'s edge'],
    ['mountain', 'The Dragon\'s Tooth', 'A caravan master points at a distant peak where wyverns circle.', 'Ask for directions'],
    ['desert', 'The Glass Sands', 'A nomad describes dunes of fused glass where the Aurel sky-fire struck.', 'Note the nomad\'s route'],
    ['underground', 'Deep Roads', 'A dwarf miner hints at roads beneath the roots of the mountains, leading to hidden halls.', 'Follow the miner\'s hint'],
    ['danger', 'The Lawless Marches', 'The kingdoms call it unclaimed. The locals call it a graveyard.', 'Learn the safest approach'],
  ];
  return kinds.map(([kind, title, text, label]) => ev({
    id: `loc-${kind}`, cat: 'Discovery', title, minAge: 14, maxAge: 80, weight: 5, cooldown: 10, when: (c) => c.g.world.features.some((f) => f.kind === kind && !c.life.discovered.includes(f.id)),
    text,
    choices: [
      { label, stat: { k: 'survival', dc: 20 }, ok: F((c) => String(c.x.msg ?? 'You learn of a new place.'), { skills: { survival: 1 } }, (c) => { const pool = c.g.world.features.filter((f) => f.kind === kind && !c.life.discovered.includes(f.id)); if (pool.length) { const f = c.r.pick(pool); c.life.discovered.push(f.id); c.x.msg = `You learned the way to ${f.name}. It now appears on your map.`; return [`Discovered: ${f.name}`]; } }), fail: F('The directions are muddled. You learn nothing.', {}) },
      { label: 'Dismiss it as a tavern tale', ok: F('The story fades into the evening.', {}) },
    ],
  }));
}

export function lifeEvents(): EventTemplate[] {
  return [
    ev({ id: 'life-leave-home', cat: 'Family', title: 'Leaving the Nest', minAge: 17, maxAge: 26, weight: 30, once: true, when: (c) => c.life.housing === 'family',
      text: (c) => `You are of age, and ${c.s.name} offers its choices. Your family would like you to stay; the world beckons.`,
      choices: [
        { label: 'Rent a room of your own', when: (c) => c.life.copper >= 2400, why: 'You haven\'t saved enough.', ok: F('A narrow bed and your own key. Freedom costs money.', { happiness: 5, attrs: { discipline: 1 } }, (c) => { c.life.housing = 'room'; }) },
        { label: 'Stay and save', ok: F('You stay with family, saving every coin.', { copper: 3000, attrs: { discipline: 1 } }) },
        { label: 'Leave for another kingdom', ok: F('You pack and go, trusting the road.', { skills: { survival: 2 }, happiness: 3, rel: { affection: -4 } }, (c) => { const ks = c.g.world.kingdoms.filter((k) => k.alive && k.id !== c.k.id); if (!ks.length) return; const k = c.r.pick(ks); const ss = c.g.world.settlements.filter((s) => s.kingdomId === k.id); if (!ss.length) return; const s = c.r.pick(ss); c.p.kingdomId = k.id; c.p.settlementId = s.id; c.x.moved = k.name; return [`You settled in ${s.name}, ${k.name}`]; }) },
      ] }),
    ev({ id: 'life-midlife', cat: 'Dilemma', title: 'The Midlife Reckoning', minAge: 40, maxAge: 54, weight: 12, once: true,
      text: 'One morning you wake with a question that will not leave: is this the life you meant to live?',
      choices: [
        { label: 'Chase an old dream', ok: F('You step off the beaten track, with fear and joy.', { happiness: 8, trait: 'curious', careerXp: -15, copper: -5000 }) },
        { label: 'Double down on what you built', ok: F('Duty is its own comfort.', { careerXp: 35, attrs: { discipline: 1 }, happiness: 2 }) },
        { label: 'Seek counsel from an elder', ok: F('The old woman\'s advice is sharp and kind.', { attrs: { wisdom: 2 }, happiness: 4 }) },
      ] }),
    ev({ id: 'life-injury', cat: 'Dilemma', title: 'A Painful Fall', minAge: 10, maxAge: 99, weight: 5, cooldown: 6,
      text: 'A misstep on a slick stair, an unlucky blow, a fall from a horse — and your leg flares with pain.',
      choices: [
        { label: 'Rest it properly', ok: F('Weeks of rest set it right.', { health: -3, happiness: -2 }) },
        { label: 'Pay a healer', when: (c) => c.life.copper >= 3000, why: 'You lack the coin.', ok: F('The healer sets the bone cleanly.', { copper: -3000, health: 4 }) },
        { label: 'Work through the pain', stat: { k: 'discipline', dc: 40 }, ok: F('Tough as nails.', { health: -5, attrs: { discipline: 1 } }), fail: F('It heals crooked.', { health: -14, attrs: { agility: -1 } }) },
      ] }),
    ev({ id: 'life-festival-luck', cat: 'Friendship', title: 'A Fortune-Teller\'s Tent', minAge: 10, maxAge: 99, weight: 4, cooldown: 10,
      text: 'A veiled woman in a gaudy tent offers to read your fortune for a silver.',
      choices: [
        { label: 'Pay and listen', when: (c) => c.life.copper >= 100, why: 'You lack a silver.', ok: F('She speaks of crowns, ruins and a long journey. It could mean anything. It also sticks with you.', { copper: -100, happiness: 3, attrs: { luck: 1 } }) },
        { label: 'Laugh and walk on', ok: F('Superstition is for the credulous.', { attrs: { wisdom: 1 } }) },
      ] }),
  ];
}

type AE = [string, EventTemplate['cat'], number, number, string, Fx];
const AMBIENT: AE[] = [
  ['amb-harvest', 'Economics', 14, 80, 'A bountiful harvest fills the granaries of the district; prices drop and spirits lift.', { happiness: 3, copper: 800 }],
  ['amb-peddler', 'Friendship', 6, 80, 'A traveling peddler arrives with news from the capital and a bundle of sweet pastries.', { happiness: 2 }],
  ['amb-lessons', 'Childhood', 5, 12, 'You spend the long summer chasing frogs, climbing trees and inventing games.', { happiness: 4, attrs: { agility: 1 } }],
  ['amb-lullaby', 'Birth', 0, 3, 'Your mother sings the same lullaby night after night, and it becomes the first song you know.', { happiness: 2 }],
  ['amb-teething', 'Birth', 0, 3, 'You take your first steps into your father\'s arms. The household cheers.', { happiness: 3, attrs: { agility: 1 } }],
  ['amb-library', 'Education', 8, 50, 'You lose yourself for a week in a battered book of travellers\' tales.', { skills: { scholarship: 1 }, attrs: { intelligence: 1 } }],
  ['amb-sparring', 'Adventure', 14, 45, 'Evening sparring with friends in the yard builds sweat, bruises and laughter.', { skills: { combat: 1 }, attrs: { strength: 1 } }],
  ['amb-market', 'Economics', 14, 80, 'A good day of haggling at the market nets you a small windfall.', { copper: 1200, skills: { commerce: 1 } }],
  ['amb-gossip', 'Friendship', 12, 90, 'Gossip courses through the neighborhood. You come out of it unscathed.', { happiness: 1 }],
  ['amb-storm', 'History', 5, 99, 'A heavy storm closes the roads for a week. Neighbors huddle together by the fire.', { happiness: 1 }],
  ['amb-wedding', 'Family', 8, 99, 'You attend a neighbor\'s wedding, dance badly and eat too much honeycake.', { happiness: 3 }],
  ['amb-pilgrim', 'Religion', 12, 99, 'A pilgrim passes through, blessing households for a crust of bread.', { skills: { faith: 1 }, happiness: 1 }],
  ['amb-moon', 'Magic', 8, 99, 'Two moons rise together, painting the village silver. Everyone steps outside to watch.', { happiness: 2, attrs: { wisdom: 1 } }],
  ['amb-feast', 'Friendship', 10, 99, 'A feast-day brings the town out in finery; the music lasts until dawn.', { happiness: 4, copper: -500 }],
  ['amb-rumor', 'Politics', 16, 99, 'Rumors from the capital speak of intrigue at court. The tavern speculates wildly.', { skills: { diplomacy: 1 } }],
  ['amb-repair', 'Economics', 14, 99, 'You spend a season mending the roof, the fence and the old cart.', { skills: { craft: 1 }, attrs: { discipline: 1 }, copper: -300 }],
  ['amb-work', 'Career', 16, 66, 'A steady season of honest work leaves you tired and quietly satisfied.', { careerXp: 10, happiness: 1 }],
  ['amb-sunrise', 'Old Age', 55, 120, 'You greet the sunrise from your porch, grateful for another day.', { happiness: 3 }],
  ['amb-grandchild', 'Family', 45, 120, 'A little voice calls you "grandfather/grandmother" for the first time, and your heart melts.', { happiness: 5 }],
  ['amb-caravan', 'Discovery', 14, 80, 'A caravan from distant lands arrives with strange fruits, curious coins and stranger stories.', { skills: { scholarship: 1 }, happiness: 1 }],
];
export function ambientEvents(): EventTemplate[] {
  return AMBIENT.map(([id, cat, lo, hi, text, fx]) => ev({
    id, cat, title: 'A Quiet Moment', minAge: lo, maxAge: hi, weight: 5, cooldown: 6, auto: true, text,
    choices: [{ label: 'Continue', ok: F(text, fx) }],
  }));
}

export function crisisPersonalEvents(): EventTemplate[] {
  return [
    ev({ id: 'conf-succession', cat: 'Politics', title: 'Two Claimants, One Throne', minAge: 16, weight: 14, cooldown: 3, when: (c) => c.k.crisis?.kind === 'succession',
      text: (c) => `The succession of ${c.k.name} is contested, with two claimants raising banners. Cousins now face cousins, and every noble house must choose.`,
      choices: [
        { label: 'Back the rightful heir', ok: F('You pledge for the heir. A risky but principled stand.', { rep: 3, kingdom: { stability: 3 }, flags: { courtFavor: 1 } }) },
        { label: 'Back the stronger claimant', ok: F('Pragmatism pays. For now.', { copper: 8000, rep: -2 }) },
        { label: 'Stay neutral and wait', ok: F('You keep your head down. The storm passes.', {}) },
      ] }),
    ev({ id: 'conf-golden', cat: 'Economics', title: 'The Golden Age', minAge: 14, weight: 12, cooldown: 4, when: (c) => c.k.crisis?.kind === 'prosperity',
      text: (c) => `${c.k.name} is prosperous: cathedrals rise, ships fill the harbor and coin flows freely.`,
      choices: [
        { label: 'Invest in the boom', when: (c) => c.life.copper >= 8000, why: 'You lack capital.', ok: F('Riding the wave pays well.', { copper: 18000, skills: { commerce: 2 } }) },
        { label: 'Enjoy the festivals', ok: F('A joyful season.', { happiness: 6 }) },
      ] }),
    ev({ id: 'conf-refugees', cat: 'Conflict', title: 'Refugees at the Gate', minAge: 14, weight: 14, cooldown: 4, when: (c) => atWar(c.g, c.k.id) || c.k.neighbors.some((n) => atWar(c.g, n)),
      text: (c) => `Columns of refugees from the frontier arrive in ${c.s.name}, hungry and haunted.`,
      choices: [
        { label: 'Shelter a family', ok: F('A family shares your hearth. Later, they leave you a gift.', { rep: 5, copper: -1000, trait: 'compassionate' }) },
        { label: 'Organise a relief fund', stat: { k: 'charisma', dc: 36 }, ok: F('Donations pour in. You become the face of the relief effort.', { rep: 6, fame: 2, kingdom: { stability: 2 } }), fail: F('The fund falters.', { rep: 1 }) },
        { label: 'Keep your door shut', ok: F('You have enough to worry about.', { rep: -2 }) },
      ] }),
    ev({ id: 'conf-disaster', cat: 'History', title: 'Disaster Strikes', minAge: 8, weight: 14, cooldown: 4, when: (c) => c.k.crisis?.kind === 'disaster',
      text: (c) => `Disaster has struck ${c.k.name}. Homes lie in ruins and the injured fill the temples.`,
      choices: [
        { label: 'Dig through the rubble', stat: { k: 'strength', dc: 36 }, ok: F('You pull survivors from the wreckage.', { rep: 7, fame: 2, health: -6 }), fail: F('You are injured in the collapse.', { health: -18 }) },
        { label: 'Distribute supplies', when: (c) => c.life.copper >= 2000, why: 'You have too little.', ok: F('Your aid is remembered.', { copper: -2000, rep: 5 }) },
        { label: 'Rebuild your own home first', ok: F('A hard, necessary choice.', { copper: -3000, skills: { craft: 2 } }) },
      ] }),
  ];
}

void flag; void clamp; void (null as unknown as Ctx);
