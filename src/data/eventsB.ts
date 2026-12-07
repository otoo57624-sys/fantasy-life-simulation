// Event library part B: career, magic, adventure, politics, religion, economy, conflict, history, discovery, dilemmas, old age, legacy.
import { CAREERS } from './careers';
import { ITEM_BY_ID } from './items';
import { MONSTERS, ANCIENT_CIVS } from './lore';
import { setCareer } from '../engine/career';
import { flag, has, type EventTemplate } from '../engine/effects';
import { ev, F, nm, tw, meet, relNpc, careerIs, isRuler, kids, coin } from '../engine/eventKit';
import { addHistory } from '../engine/history';
import { carveRegion, createKingdomFrom, declareWar, makePeace } from '../engine/kingdom';
import { atWar, isAlive } from '../engine/lifecycle';
import { clamp } from '../engine/rng';
import { classRank } from '../engine/character';
import { fullName, logLife } from '../engine/util';
import { addItem } from '../engine/inventory';

export const EVENTS_B: EventTemplate[] = [
  // ------------------------------------------------------------------ CAREER
  ev({ id: 'career-none', cat: 'Career', title: 'A Need for Work', minAge: 15, maxAge: 66, weight: 60, cooldown: 2, when: (c) => c.p.careerId === 'none' && c.life.edu.path === 'none',
    text: (c) => `You are of working age in ${c.s.name} with no trade of your own. Bills do not pay themselves. Several leads present themselves.`,
    choices: [
      { label: 'Take farm work', ok: F('Honest, tiring, and steady.', { skills: { survival: 2 } }, (c) => { setCareer(c.g, c.p, c.life, 'farmer', 0); }) },
      { label: 'Apprentice at the smithy', when: (c) => c.p.attrs.strength >= 35, why: 'The smith wants someone stronger.', ok: F('The forge is hot and the master is harsh, but you learn.', { skills: { craft: 3 } }, (c) => { setCareer(c.g, c.p, c.life, 'blacksmith', 0); }) },
      { label: 'Run errands for a merchant', when: (c) => c.p.attrs.charisma >= 35, why: 'Merchants want a charming face.', ok: F('You learn the price of everything.', { skills: { commerce: 3 } }, (c) => { setCareer(c.g, c.p, c.life, 'merchant', 0); }) },
      { label: 'Join the militia', when: (c) => c.p.attrs.strength >= 30, why: 'The militia wants stronger recruits.', ok: F('Drills, rations and rough company.', { skills: { combat: 3 } }, (c) => { setCareer(c.g, c.p, c.life, 'soldier', 0); }) },
      { label: 'Carpenter\'s apprentice', ok: F('Sawdust, patience and a growing eye for joinery.', { skills: { craft: 3 } }, (c) => { setCareer(c.g, c.p, c.life, 'carpenter', 0); }) },
      { label: 'Take odd jobs and see', ok: F('You drift, but you gather contacts.', { skills: { survival: 1, commerce: 1 }, copper: 1500 }) },
    ] }),
  ev({ id: 'career-offer', cat: 'Career', title: 'A Better Position', minAge: 18, maxAge: 62, weight: 8, cooldown: 7, when: (c) => c.p.careerId !== 'none' && !CAREERS[c.p.careerId].special && c.p.careerLevel < 4,
    text: (c) => `Word reaches you of a vacancy for a more senior ${CAREERS[c.p.careerId].name.toLowerCase()} in a nearby town. The pay is better; the competition is fierce.`,
    choices: [
      { label: 'Apply with confidence', stat: { k: 'charisma', dc: 38 }, ok: F('You are chosen over three rivals. Your reputation grows.', { careerXp: 60, rep: 3, copper: 2000 }), fail: F('Another candidate is chosen. You swallow your pride.', { happiness: -3 }) },
      { label: 'Ask your superior for a raise', stat: { k: 'diplomacy', dc: 32 }, ok: F('You are rewarded for your forthrightness.', { careerXp: 30, copper: 3000 }), fail: F('You are told to be grateful for what you have.', { happiness: -3, rep: -1 }) },
      { label: 'Stay and keep working', ok: F('Slow and steady.', { careerXp: 15, attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'career-mentor', cat: 'Career', title: 'A Master Offers Training', minAge: 16, maxAge: 50, weight: 7, cooldown: 12, when: (c) => c.p.careerId !== 'none' && !CAREERS[c.p.careerId].special,
    setup: (c) => meet(c, 'mentor', { minEq: 40, maxEq: 66, careerId: c.p.careerId }),
    text: (c) => `${nm(c)}, a veteran ${CAREERS[c.p.careerId].name.toLowerCase()} of some renown, offers to take you under their wing for a season.`,
    choices: [
      { label: 'Devote yourself to the lessons', ok: F((c) => `${nm(c)} drives you hard. By season's end you are visibly better.`, { careerXp: 55, rel: { respect: 20, trust: 14, familiarity: 14 }, relKind: 'mentor' }, (c) => { const k = CAREERS[c.p.careerId].primary; c.life.skills[k] = clamp(c.life.skills[k] + 5); return [`+5 ${k} skill`]; }) },
      { label: 'Learn what you can, quietly', ok: F('You take the useful parts and skip the lectures.', { careerXp: 25, rel: { respect: 6 }, relKind: 'mentor' }) },
    ] }),
  ev({ id: 'career-scandal', cat: 'Career', title: 'Scandal in the Ranks', minAge: 18, maxAge: 66, weight: 6, cooldown: 12, when: (c) => c.p.careerId !== 'none',
    text: (c) => `A colleague has been caught embezzling and implicates your whole ${CAREERS[c.p.careerId].cat.toLowerCase()} circle. The truth is murky.`,
    choices: [
      { label: 'Testify honestly', ok: F('Truth wins, though you lose a few friends.', { rep: 4, attrs: { wisdom: 1 }, careerXp: 20 }) },
      { label: 'Protect the colleague', ok: F('You stand with your colleague. Opinion divides.', { rep: -2, rel: { trust: 8 }, trait: 'loyal' }) },
      { label: 'Exploit the vacancy', ok: F('You rise as others fall. A cold calculation.', { careerXp: 55, rep: -4, trait: 'ruthless', infamy: 2 }) },
    ] }),
  ev({ id: 'career-big-job', cat: 'Career', title: 'The Great Commission', minAge: 20, maxAge: 66, weight: 6, cooldown: 12, when: (c) => c.p.careerLevel >= 2 && c.p.careerId !== 'none' && !CAREERS[c.p.careerId].special,
    text: (c) => `A wealthy patron offers you the commission of a lifetime: a piece of work that would make a ${CAREERS[c.p.careerId].name.toLowerCase()}'s name — or break it.`,
    choices: [
      { label: 'Take it, and give it everything', stat: { k: 'discipline', dc: 46 }, ok: F('The work is a triumph. Your name is spoken with respect across the region.', { careerXp: 90, rep: 6, fame: 4, copper: 25000 }), fail: F('The pressure crushes you. The patron is cool.', { careerXp: 10, rep: -3, happiness: -6 }) },
      { label: 'Take it with a partner', ok: F('Together you deliver well, splitting the glory and the pay.', { careerXp: 50, rep: 3, copper: 12000 }) },
      { label: 'Decline politely', ok: F('The patron finds someone else.', { happiness: 1 }) },
    ] }),

  // ------------------------------------------------------------------ MAGIC
  ev({ id: 'magic-surge', cat: 'Magic', title: 'A Wild Surge', minAge: 12, maxAge: 99, weight: 7, cooldown: 8, when: (c) => c.life.magic.awakened,
    text: 'Between one breath and the next, your magic slips its leash. Windows rattle, the air shimmers, and bystanders freeze in terror.',
    choices: [
      { label: 'Force it back with discipline', stat: { k: 'magic', dc: 38 }, ok: F('You bring the surge to heel — and learn the shape of your limits.', { control: 4, mastery: 3 }), fail: F('You succeed too late; there is damage to repay.', { control: 1, copper: -6000, rep: -3 }) },
      { label: 'Channel it into something useful', stat: { k: 'creativity', dc: 40 }, ok: F('You redirect the surge into a dazzling display that wins applause.', { mastery: 5, fame: 1, rep: 2 }), fail: F('It fizzles, singeing your eyebrows.', { health: -4 }) },
      { label: 'Flee the scene', ok: F('You vanish before anyone can ask questions. The rumor mill takes over.', { rep: -3, happiness: -3 }) },
    ] }),
  ev({ id: 'magic-duel', cat: 'Magic', title: 'A Challenge of Mages', minAge: 16, maxAge: 99, weight: 6, cooldown: 12, when: (c) => c.life.magic.awakened && c.p.affinity >= 25,
    setup: (c) => meet(c, 'rival', { minEq: 20, maxEq: 55, careerId: 'mage' }),
    text: (c) => `${nm(c)}, a mage of rising renown, challenges you to a formal duel of spells before the magisters. The crowd gathers.`,
    choices: [
      { label: 'Accept and fight to win', stat: { k: 'magic', dc: 40 }, ok: F((c) => `Your spellwork is superb. ${nm(c)} concedes with a bow.`, { fame: 4, rep: 4, mastery: 4, control: 2, rel: { respect: 16, conflict: -6 }, relKind: 'rival' }), fail: F((c) => `${nm(c)} out-casts you. A humbling loss.`, { health: -8, rep: -3, mastery: 2, rel: { respect: 8 }, relKind: 'rival' }) },
      { label: 'Propose a demonstration instead', ok: F((c) => `You and ${nm(c)} share the stage in a joint exhibition. Respect all around.`, { rep: 3, rel: { respect: 12, trust: 8 } }) },
      { label: 'Decline', ok: F('Some call it wisdom, others cowardice.', { rep: -1 }) },
    ] }),
  ev({ id: 'magic-forbidden', cat: 'Magic', title: 'The Stranger\'s Offer', minAge: 18, maxAge: 80, weight: 5, cooldown: 20, when: (c) => c.life.magic.awakened && (has(c, 'ambitious') || has(c, 'curious') || has(c, 'arrogant')),
    text: 'A hooded stranger finds you in a quiet street and offers a battered book: "The Whisper Codex. Knowledge your masters have forbidden. Take it, or forget my face."',
    choices: [
      { label: 'Take the codex', ok: F('It is warm to the touch. Within a week the voices begin.', { item: 'forbidden-codex', forbidden: 8, corruption: 6, infamy: 1 }) },
      { label: 'Report the stranger to the magisters', ok: F('The magisters are grateful. The stranger is never seen again.', { rep: 5, attrs: { wisdom: 1 }, careerXp: 20 }) },
      { label: 'Refuse and walk away', ok: F('Some doors are best left shut.', { attrs: { discipline: 1, wisdom: 1 } }) },
    ] }),
  ev({ id: 'magic-leyline', cat: 'Magic', title: 'A Ley-line Beneath Your Feet', minAge: 14, maxAge: 99, weight: 5, cooldown: 14, when: (c) => c.life.magic.awakened,
    text: (c) => `While walking near ${c.s.name}, your skin prickles. A hidden ley-line runs beneath the hills, humming at the edge of hearing.`,
    choices: [
      { label: 'Meditate upon it', stat: { k: 'discipline', dc: 36 }, ok: F('The ley-line sings through you. Your reserves swell.', { mastery: 6, control: 3, skills: { arcana: 3 } }), fail: F('The energy overwhelms you and you faint.', { health: -5, mastery: 2 }) },
      { label: 'Map it for the local mages', ok: F('The academy pays well for good maps.', { copper: 8000, rep: 3, skills: { scholarship: 2 } }) },
    ] }),
  ev({ id: 'magic-apprentice', cat: 'Magic', title: 'An Eager Apprentice', minAge: 28, maxAge: 99, weight: 5, cooldown: 14, when: (c) => c.life.magic.awakened && c.life.magic.control >= 40,
    setup: (c) => meet(c, 'student', { minEq: 12, maxEq: 20 }),
    text: (c) => `${nm(c)}, a young talent, begs you to teach them. Some say teaching is the surest way to master your own craft.`,
    choices: [
      { label: 'Take them on', ok: F((c) => `${nm(c)} becomes your apprentice. Their questions sharpen your own understanding.`, { mastery: 4, rel: { respect: 14, trust: 12, familiarity: 14 }, relKind: 'student', rep: 2, famRep: 1 }) },
      { label: 'Refuse — you have no time', ok: F('The youngster slinks away.', { happiness: -1 }) },
    ] }),
  ev({ id: 'magic-bloodline', cat: 'Magic', title: 'The Blood Remembers', minAge: 14, maxAge: 99, weight: 10, once: true, when: (c) => !!c.p.bloodline,
    text: (c) => `Cloaked figures arrive: scholars of a hidden order that tracks ${c.p.bloodline}. They say you carry the old blood, and that a prophecy — "The Sundered Crown" — stirs.`,
    choices: [
      { label: 'Hear them out', ok: F('They tell you of vanished empires and your place among them.', { skills: { scholarship: 4 }, attrs: { wisdom: 2 }, flags: { orderContact: 1 }, rare: 'echo', feat: 'Learned of an ancient bloodline' }) },
      { label: 'Drive them off', ok: F('You will not be a pawn of dead kings.', { attrs: { discipline: 1 }, trait: 'rebellious' }) },
      { label: 'Demand a price for knowing', ok: F('They pay well, reluctantly.', { copper: 40000, trait: 'greedy' }) },
    ] }),
  ev({ id: 'magic-mundane', cat: 'Magic', title: 'A World of Wonders You Cannot Touch', minAge: 14, maxAge: 40, weight: 6, once: true, when: (c) => !c.p.school,
    text: 'You watch a classmate conjure a glowing sphere with a laugh. You feel nothing from the same gestures. Some people are not made for magic. What will you do with that?',
    choices: [
      { label: 'Prove that steel and wits are enough', ok: F('You train harder than anyone. Mundane does not mean weak.', { attrs: { strength: 1, discipline: 2 }, skills: { combat: 2 }, trait: 'disciplined' }) },
      { label: 'Study magic as a scholar', ok: F('If you cannot cast, you will understand.', { skills: { scholarship: 3, arcana: 2 }, attrs: { intelligence: 1 } }) },
      { label: 'Seek artifacts that can equal it', ok: F('Relics, charms, trinkets: a different path to power.', { skills: { survival: 1 }, flags: { relicSeeker: 1 } }) },
    ] }),

  // ------------------------------------------------------------------ ADVENTURE
  ev({ id: 'adv-caravan', cat: 'Adventure', title: 'Ambush on the Road', minAge: 15, maxAge: 60, weight: 8, cooldown: 6,
    text: (c) => `A merchant caravan you travel with is ambushed on the road out of ${c.s.name}. Bandits spill from the trees.`,
    choices: [
      { label: 'Defend the caravan', stat: { k: 'power', dc: 28 }, ok: F('You drive off the bandits. The merchants reward you handsomely.', { copper: 18000, rep: 4, fame: 2, skills: { combat: 3 } }), fail: F('You are overwhelmed and wounded; goods lost.', { health: -16, copper: -3000, rep: -2 }) },
      { label: 'Slip away and fetch help', stat: { k: 'agility', dc: 32 }, ok: F('You return with soldiers. Not glorious, but effective.', { rep: 2, skills: { survival: 2 } }), fail: F('You are caught, searched and left bruised.', { health: -8, copper: -2000 }) },
      { label: 'Negotiate with the bandits', stat: { k: 'diplomacy', dc: 40 }, ok: F('Words work where blades might not. Everyone lives.', { rep: 3, skills: { diplomacy: 3 }, copper: 5000 }), fail: F('They laugh and take everything.', { copper: -5000, happiness: -4 }) },
    ] }),
  ev({ id: 'adv-ruin', cat: 'Discovery', title: 'A Door in the Hillside', minAge: 14, maxAge: 70, weight: 7, cooldown: 8,
    text: 'After a landslide, a stone door appears in the hillside, carved with a pattern you almost recognize. Nobody has been inside for a thousand years.',
    choices: [
      { label: 'Explore it now', stat: { k: 'survival', dc: 30 }, ok: F('Beyond the door: dust, mosaics and a small chamber of tarnished relics.', { skills: { scholarship: 3, survival: 2 }, item: 'ancient-coin', fame: 2, feat: 'Opened an ancient door' }, (c) => { const hidden = c.g.world.features.filter((f) => !c.life.discovered.includes(f.id) && f.kind === 'ruin'); if (hidden.length) { const f = c.r.pick(hidden); c.life.discovered.push(f.id); return [`Discovered a hidden location: ${f.name}`]; } }), fail: F('A trap springs. You escape bruised and empty-handed.', { health: -14, skills: { survival: 1 } }) },
      { label: 'Report to scholars', ok: F('Scholars are thrilled. You are named in the record.', { rep: 3, skills: { scholarship: 2 }, fame: 1, copper: 4000 }) },
      { label: 'Seal it and leave', ok: F('Some things are best left buried.', { attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'adv-map', cat: 'Adventure', title: 'The Treasure Map', minAge: 14, maxAge: 70, weight: 6, cooldown: 12,
    text: 'A dying sailor presses a crude map into your hand and a coin: "The Lantern Isle. Under the three stones." He stops breathing mid-word.',
    choices: [
      { label: 'Sail to the Isles at once', stat: { k: 'survival', dc: 34 }, ok: F('Under the third stone: a chest of old coin and a curious amulet.', { copper: 60000, item: 'sun-amulet', fame: 3, skills: { survival: 3 } }), fail: F('The storm season is cruel. You return with nothing but stories.', { health: -10, copper: -4000 }) },
      { label: 'Sell the map', ok: F('A trader pays you a fair price.', { copper: 8000 }) },
      { label: 'Burn it — treasure hunters die young', ok: F('Prudence wins.', { attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'adv-guild-invite', cat: 'Adventure', title: 'The Guild Recruiter', minAge: 16, maxAge: 50, weight: 7, cooldown: 12, when: (c) => !c.life.guild,
    text: (c) => `A recruiter from the Adventurers' Guild in ${c.s.name} watches you handle a rough moment with composure. "You have the look," she says. "Want to join?"`,
    choices: [
      { label: 'Join the guild', ok: F('You sign the register. Copper rank — the bottom, with room to climb.', { rep: 2, skills: { survival: 2 } }, (c) => { c.life.guild = { name: `${c.s.name} Adventurers' Guild`, rank: 0 }; return ['Joined the Adventurers\' Guild']; }) },
      { label: 'Not interested', ok: F('She shrugs and moves on.', {}) },
    ] }),
  ev({ id: 'adv-pirates', cat: 'Adventure', title: 'Pirates off the Coast', minAge: 16, maxAge: 55, weight: 5, cooldown: 12, when: (c) => c.k.continent === 4 || c.k.name.length % 3 === 0,
    text: 'Black sails on the horizon. A pirate crew demands tribute from your ship — or that you join them.',
    choices: [
      { label: 'Fight for the ship', stat: { k: 'power', dc: 34 }, ok: F('You turn the tide of the boarding action. Sailors sing of it.', { fame: 3, rep: 3, copper: 15000, skills: { combat: 3 } }), fail: F('You are thrown into the sea and fished out half-drowned.', { health: -18, copper: -3000 }) },
      { label: 'Join the pirates', ok: F('The Free Tide takes you aboard. A rough life, a wide sea.', { infamy: 6, rep: -8, copper: 20000, trait: 'rebellious' }) },
      { label: 'Pay the tribute', when: (c) => c.life.copper >= 5000, why: 'You lack the coin.', ok: F('A costly lesson in diplomacy.', { copper: -5000 }) },
    ] }),

  // ------------------------------------------------------------------ POLITICS
  ev({ id: 'pol-court-invite', cat: 'Politics', title: 'An Invitation to Court', minAge: 18, maxAge: 70, weight: 6, cooldown: 12, when: (c) => classRank(c.p.cls) >= 4 || c.life.fame >= 20,
    text: (c) => `The court of ${c.k.name} invites you to a winter banquet. Rumors say the ${c.k.government === 'monarchy' ? 'king' : 'ruling council'} is looking for new talents.`,
    choices: [
      { label: 'Charm the court', stat: { k: 'charisma', dc: 42 }, ok: F('You are the evening\'s delight. A noble asks you to visit again.', { rep: 5, fame: 3, skills: { diplomacy: 3 }, flags: { courtFavor: 1 } }), fail: F('You commit a minor faux pas that becomes the evening\'s gossip.', { rep: -3, happiness: -4 }) },
      { label: 'Observe quietly and take notes', ok: F('You learn who whispers to whom. Valuable intelligence.', { skills: { diplomacy: 2 }, attrs: { wisdom: 1 }, flags: { courtIntel: 1 } }) },
      { label: 'Decline', ok: F('Your absence is noted, and discussed.', { rep: -1 }) },
    ] }),
  ev({ id: 'pol-tax-revolt', cat: 'Politics', title: 'The Tax Riot', minAge: 18, maxAge: 70, weight: 6, cooldown: 12, when: (c) => c.k.tax >= 18 || c.k.stability < 45,
    text: (c) => `Tax collectors in ${c.s.name} are met with stones and pitchforks. The crowd turns toward the market square, looking for a voice.`,
    choices: [
      { label: 'Speak for the crowd', stat: { k: 'charisma', dc: 40 }, ok: F('You channel their anger into a petition. The ruler eases the levy.', { rep: 6, fame: 3, kingdom: { stability: 3 }, hist: { text: `A petition led by ${'a local figure'} reduced taxes in the realm.`, sig: 2 } }), fail: F('The crowd turns violent. You are lucky to escape.', { health: -8, rep: -3, kingdom: { stability: -3 } }) },
      { label: 'Help the guard keep order', ok: F('Order is restored; the nobles remember who stood with them.', { rep: -2, copper: 3000, flags: { courtFavor: 1 } }) },
      { label: 'Stay home and bar the door', ok: F('The riot burns out by morning.', {}) },
    ] }),
  ev({ id: 'pol-envoy', cat: 'Politics', title: 'A Peace Envoy', minAge: 24, maxAge: 70, weight: 14, cooldown: 8, when: (c) => atWar(c.g, c.k.id) && (careerIs(c, 'diplomat', 'advisor', 'noble') || c.life.skills.diplomacy >= 40),
    text: (c) => `${c.k.name} is at war and weary of it. The court seeks someone with your skill to carry a peace proposal across the front.`,
    choices: [
      { label: 'Carry the offer', stat: { k: 'diplomacy', dc: 46 }, ok: F('You find a common ground — and an armistice follows.', { fame: 5, rep: 8, careerXp: 70, feat: 'Brokered a peace between kingdoms' }, (c) => { const w = c.g.world.wars.find((x) => x.a === c.k.id || x.b === c.k.id); if (w) { makePeace(c.g, w.id, `${fullName(c.p)} brokered the peace between ${c.g.world.kingdoms[w.a].name} and ${c.g.world.kingdoms[w.b].name}.`); c.g.history[c.g.history.length - 1].player = true; c.k.stability = clamp(c.k.stability + 6); } }), fail: F('The enemy sends you home with insults and a rejection.', { rep: -2, happiness: -3, careerXp: 10 }) },
      { label: 'Decline — it is too dangerous', ok: F('Someone else goes. The war goes on.', { happiness: -1 }) },
    ] }),
  ev({ id: 'pol-conspiracy', cat: 'Politics', title: 'Whispers of a Conspiracy', minAge: 22, maxAge: 70, weight: 6, cooldown: 14, when: (c) => classRank(c.p.cls) >= 4 || careerIs(c, 'noble', 'advisor', 'royalGuard', 'general'),
    text: (c) => `A group of nobles in ${c.k.name} approaches you. They are planning to replace the ruler and want your support — or at least your silence.`,
    choices: [
      { label: 'Join the conspiracy', stat: { k: 'stealth', dc: 36 }, ok: F('The plot succeeds quietly. The new regime rewards you.', { rep: -2, infamy: 3, copper: 30000, careerXp: 80, kingdom: { stability: -6 }, hist: { text: `A palace conspiracy reshaped the court of the realm.`, sig: 3 } }), fail: F('The plot is discovered. You flee into exile for a time.', { rep: -15, infamy: 8, copper: -15000, health: -6 }) },
      { label: 'Warn the ruler', ok: F('The conspirators are arrested. You are rewarded and hated in equal measure.', { rep: 8, careerXp: 50, copper: 10000, kingdom: { stability: 4 }, flags: { courtFavor: 1 } }) },
      { label: 'Pretend you heard nothing', ok: F('Silence is its own decision.', { attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'pol-found-kingdom', cat: 'Politics', title: 'The Founding of a Realm', minAge: 26, maxAge: 66, weight: 6, cooldown: 20, once: true, when: (c) => c.life.fame >= 45 && c.p.attrs.leadership >= 50 && !isRuler(c) && c.life.reputation >= 10 && c.g.world.kingdoms.length < 34,
    text: 'Followers, veterans and refugees look to you. A tract of land stands unclaimed — or held loosely by a failing lord — and the people there beg for a banner to gather beneath. This is the chance to found a realm.',
    choices: [
      { label: 'Raise your banner and found a kingdom', stat: { k: 'leadership', dc: 55 }, ok: F((c) => String(c.x.msg ?? 'You raise your banner.'), { rep: 8, fame: 12 }, (c) => {
        const reg = carveRegion(c.g, c.r, 40);
        if (!reg) { c.x.msg = 'You rally followers but find no land to claim.'; return; }
        const k = createKingdomFrom(c.g, c.r, reg.cells, reg.from, c.p, { government: 'monarchy', reason: `${fullName(c.p)} gathered followers and raised a banner.` });
        c.life.feats.push(`Founded the kingdom of ${k.name}`); c.life.flags.foundedKingdom = 1; c.life.titles.push(`Founder of ${k.name}`);
        addHistory(c.g, c.year, `${fullName(c.p)} founded the kingdom of ${k.name}${reg.from >= 0 ? ` by breaking from ${c.g.world.kingdoms[reg.from].name}` : ' on unclaimed land'}.`, 'kingdom', 5, k.id, true);
        c.x.msg = `You raise your banner and ${k.name} is born. You are now ${c.p.title}.`; return [`Founded the Kingdom of ${k.name}`];
      }), fail: F('Your followers disperse when the first lord marches against you.', { rep: -5, happiness: -8, copper: -20000 }) },
      { label: 'Support an existing ruler instead', ok: F('Wise counsel: not everyone is meant to wear a crown.', { rep: 4, attrs: { wisdom: 1 }, careerXp: 40 }) },
    ] }),
  ev({ id: 'pol-heir-court', cat: 'Politics', title: 'The Heir\'s Burden', minAge: 12, maxAge: 60, weight: 12, cooldown: 8, when: (c) => c.k.heirId === c.p.id && c.k.rulerId !== c.p.id,
    text: (c) => `As heir to ${c.k.name}, every courtier smiles at you — and some sharpen knives. Your sibling-claimants whisper. The ruler's health is a matter of public gossip.`,
    choices: [
      { label: 'Build alliances among the lords', stat: { k: 'diplomacy', dc: 36 }, ok: F('Your support grows. If the throne passes to you, it will pass smoothly.', { rep: 4, famRep: 3, skills: { diplomacy: 3 }, flags: { heirSupport: 1 } }), fail: F('Your overtures are read as ambition.', { rep: -2 }) },
      { label: 'Train with the royal guard', ok: F('Ready for what may come.', { skills: { combat: 3, command: 2 }, attrs: { strength: 1 } }) },
      { label: 'Study statecraft with the chancellor', ok: F('Governing is a learned art.', { skills: { diplomacy: 2, scholarship: 3 }, attrs: { wisdom: 2 } }) },
    ] }),
  ev({ id: 'pol-decree', cat: 'Politics', title: 'A Matter for the Throne', minAge: 14, maxAge: 99, weight: 40, cooldown: 2, when: (c) => isRuler(c),
    text: (c) => `Your advisors in ${c.k.name} present three pressing matters: a treasury ${c.k.wealth < 45 ? 'running thin' : 'in decent order'}, restless factions, and neighbors who watch your borders. What do you decree?`,
    choices: [
      { label: 'Raise taxes to fill the treasury', ok: F('Coin flows in. Grumbling follows.', { kingdom: { wealth: 4, stability: -4 }, rep: -2, copper: 40000 }, (c) => { c.k.tax = clamp(c.k.tax + 3, 3, 40); }) },
      { label: 'Lower taxes and hold a festival', ok: F('The people cheer. The treasury winces.', { kingdom: { stability: 5, wealth: -3 }, rep: 4, happiness: 3 }, (c) => { c.k.tax = clamp(c.k.tax - 3, 3, 40); }) },
      { label: 'Expand the army', ok: F('Banners are raised and barracks filled.', { kingdom: { military: 6, wealth: -3 }, rep: 1 }) },
      { label: 'Invest in academies and roads', ok: F('A long-term investment that will outlast you.', { kingdom: { wealth: 3, stability: 2, reputation: 3 }, fame: 2, copper: -20000, famRep: 3 }, (c) => { c.k.magicLevel = clamp(c.k.magicLevel + 3); }) },
    ] }),
  ev({ id: 'pol-ruler-war', cat: 'Conflict', title: 'The Crown Decides War', minAge: 18, maxAge: 99, weight: 12, cooldown: 6, when: (c) => isRuler(c) && !atWar(c.g, c.k.id) && c.k.neighbors.length > 0,
    text: (c) => `Generals urge you to strike at a weak neighbor. Others warn that peace is cheaper than glory. ${c.k.neighbors.length} neighbors border ${c.k.name}.`,
    choices: [
      { label: 'Declare war on the weakest neighbor', ok: F((c) => String(c.x.msg ?? 'War is declared.'), { rep: -2 }, (c) => {
        const ns = c.k.neighbors.map((n) => c.g.world.kingdoms[n]).filter((n) => n.alive && !atWar(c.g, n.id));
        if (!ns.length) { c.x.msg = 'No target is available.'; return; }
        const t = ns.sort((a, b) => a.military - b.military)[0];
        declareWar(c.g, c.k.id, t.id, 'the ambition of the crown');
        c.g.history[c.g.history.length - 1].player = true; c.x.msg = `You declare war on ${t.name}. The banners are raised.`;
      }) },
      { label: 'Offer a marriage alliance to a neighbor', ok: F('Wedding bells instead of war drums.', { kingdom: { stability: 3, reputation: 4 }, famRep: 3, rep: 3 }, (c) => { const n = c.k.neighbors[0]; if (n !== undefined) { c.g.world.opinion[c.k.id][n] += 25; c.g.world.opinion[n][c.k.id] += 25; } }) },
      { label: 'Keep the peace and fortify the borders', ok: F('Quiet strength is its own deterrent.', { kingdom: { military: 3, stability: 2 } }) },
    ] }),

  // ------------------------------------------------------------------ RELIGION
  ev({ id: 'rel-pilgrimage', cat: 'Religion', title: 'The Pilgrimage', minAge: 14, maxAge: 80, weight: 6, cooldown: 14,
    text: (c) => `A great pilgrimage leaves ${c.s.name} for the holy sites of the faith. Many go; some do not return.`,
    choices: [
      { label: 'Join the pilgrimage', stat: { k: 'survival', dc: 26 }, ok: F('Months of road, prayer and community. You return changed.', { attrs: { wisdom: 2, discipline: 1 }, skills: { faith: 4 }, happiness: 5 }), fail: F('A fever on the road lays you low.', { health: -12, skills: { faith: 2 } }) },
      { label: 'Donate to the temple instead', when: (c) => c.life.copper >= 3000, why: 'You cannot spare the coin.', ok: F('The priests bless your name.', { copper: -3000, rep: 3, skills: { faith: 1 } }) },
      { label: 'Stay home', ok: F('Work will not do itself.', {}) },
    ] }),
  ev({ id: 'rel-schism', cat: 'Religion', title: 'The Schism', minAge: 18, maxAge: 80, weight: 5, cooldown: 20,
    text: (c) => `A charismatic preacher in ${c.s.name} is splitting the faith: ritual and hierarchy versus a simpler, personal worship. Neighbors choose sides.`,
    choices: [
      { label: 'Follow the reformer', ok: F('You are swept into a movement. Some doors close; others open.', { rep: -2, attrs: { charisma: 1 }, trait: 'rebellious', happiness: 3 }) },
      { label: 'Defend the old ways', ok: F('You stand with tradition. The temple remembers.', { rep: 3, trait: 'loyal', skills: { faith: 2 } }) },
      { label: 'Mediate between factions', stat: { k: 'diplomacy', dc: 42 }, ok: F('Calm words prevent bloodshed. A rare peace.', { rep: 6, fame: 2, skills: { diplomacy: 3 }, kingdom: { stability: 3 } }), fail: F('Both sides turn on you.', { rep: -4, health: -4 }) },
    ] }),
  ev({ id: 'rel-miracle', cat: 'Religion', title: 'A Sign in the Sky', minAge: 10, maxAge: 99, weight: 4, cooldown: 25,
    text: 'A pillar of light descends upon the temple at dusk and the bells ring unprompted. Some call it a miracle, others a mage\'s trick.',
    choices: [
      { label: 'Fall to your knees', ok: F('Whatever it was, it moves you.', { attrs: { wisdom: 1 }, skills: { faith: 3 }, happiness: 5 }) },
      { label: 'Investigate it', stat: { k: 'scholar', dc: 42 }, ok: F('You find traces of a ley surge. Not a god, but not nothing.', { skills: { scholarship: 3, arcana: 2 }, attrs: { intelligence: 1 } }), fail: F('You find nothing. Perhaps it is best so.', {}) },
    ] }),
  ev({ id: 'rel-doubt', cat: 'Religion', title: 'A Crisis of Faith', minAge: 22, maxAge: 90, weight: 5, cooldown: 20, when: (c) => c.life.skills.faith >= 10 || careerIs(c, 'priest'),
    text: 'After a hard season of loss, the old prayers feel hollow. You wonder whether anyone is listening.',
    choices: [
      { label: 'Wrestle with the doubt', ok: F('A darker, deeper, more honest faith emerges.', { attrs: { wisdom: 2 }, skills: { faith: 3 } }) },
      { label: 'Leave the faith', ok: F('Freedom and loneliness arrive together.', { trait: 'rebellious', happiness: -3, skills: { faith: -4 } }) },
      { label: 'Confide in a priest', ok: F('The priest\'s answer is more human than doctrinal. It helps.', { happiness: 4 }) },
    ] }),

  // ------------------------------------------------------------------ ECONOMICS
  ev({ id: 'eco-windfall', cat: 'Economics', title: 'An Unexpected Windfall', minAge: 16, maxAge: 99, weight: 5, cooldown: 10,
    text: 'A distant relative whose name you barely recall has left you a small sum, with a letter and a curious trinket.',
    choices: [
      { label: 'Invest it in a venture', stat: { k: 'commerce', dc: 24 }, ok: F('The venture pays off handsomely.', { copper: 22000, skills: { commerce: 2 } }), fail: F('The venture falters. You break even.', { copper: 4000 }) },
      { label: 'Spend it on a comfortable year', ok: F('A year of ease.', { copper: 9000, happiness: 6 }) },
      { label: 'Save it for hard times', ok: F('A buffer against the storm.', { copper: 12000, attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'eco-thief', cat: 'Economics', title: 'A Thief in the Night', minAge: 14, maxAge: 99, weight: 5, cooldown: 10, when: (c) => c.life.copper > 3000,
    text: 'You wake to the faint click of a window latch. Someone is in the house.',
    choices: [
      { label: 'Confront the thief', stat: { k: 'power', dc: 22 }, ok: F('The thief flees, dropping part of the haul.', { rep: 2, skills: { combat: 1 }, copper: 1000 }), fail: F('The thief is better than you thought. They get away with a purse.', { health: -8, copper: -6000 }) },
      { label: 'Raise the alarm', ok: F('Neighbors arrive; the thief vanishes into the dark.', { copper: -1500 }) },
      { label: 'Pretend to be asleep', ok: F('A coward\'s way, but you keep your skin.', { copper: -5000, happiness: -3 }) },
    ] }),
  ev({ id: 'eco-trade-boom', cat: 'Economics', title: 'The Trade Winds', minAge: 18, maxAge: 70, weight: 6, cooldown: 8, when: (c) => careerIs(c, 'merchant', 'guildMember', 'guildMaster', 'explorer') || c.life.skills.commerce >= 20,
    text: (c) => `A convoy is forming to carry spices and silk from the ports to ${c.s.name}. Margins promise to be high; so are the risks.`,
    choices: [
      { label: 'Back the convoy heavily', when: (c) => c.life.copper >= 20000, why: 'You lack capital.', stat: { k: 'commerce', dc: 40 }, ok: F('The convoy arrives and your profit is excellent.', { copper: 60000, skills: { commerce: 3 }, rep: 2 }), fail: F('Pirates and bad weather cost you dearly.', { copper: -20000, happiness: -5 }) },
      { label: 'A modest stake', when: (c) => c.life.copper >= 4000, why: 'You lack capital.', ok: F('A small, safe gain.', { copper: 6000, skills: { commerce: 1 } }) },
      { label: 'Sit it out', ok: F('Opportunities come and go.', {}) },
    ] }),
  ev({ id: 'eco-debt', cat: 'Economics', title: 'The Debt Collector', minAge: 16, maxAge: 99, weight: 30, cooldown: 3, when: (c) => c.life.copper < -2000,
    text: 'A pair of lean men in grey coats arrive at your door, politely reminding you of your obligations.',
    choices: [
      { label: 'Negotiate a payment plan', stat: { k: 'diplomacy', dc: 34 }, ok: F('You agree to payments you can manage.', { copper: 10000, rep: 1 }), fail: F('They are not impressed. Interest compounds.', { happiness: -5, rep: -2 }) },
      { label: 'Work extra to pay it off', ok: F('Your back aches but your debts shrink.', { copper: 12000, health: -4, attrs: { discipline: 1 } }) },
      { label: 'Flee to another town', ok: F('You start over in a new place, leaving a name behind.', { copper: 4000, rep: -8, infamy: 2 }) },
    ] }),

  // ------------------------------------------------------------------ CONFLICT (war, crisis)
  ev({ id: 'conf-draft', cat: 'Conflict', title: 'The Conscription Drums', minAge: 17, maxAge: 45, weight: 22, cooldown: 4, when: (c) => atWar(c.g, c.k.id) && !careerIs(c, 'soldier', 'knight', 'general', 'royalGuard') && !isRuler(c),
    text: (c) => `${c.k.name} is at war and the recruiters have come to ${c.s.name}. Men and women of fighting age are being called to the banners.`,
    choices: [
      { label: 'Answer the call', ok: F('You march with the levy. War changes everyone.', { skills: { combat: 4, command: 2 }, attrs: { strength: 1, discipline: 2 }, rep: 4, health: -6 }, (c) => { if (c.p.careerId === 'none') setCareer(c.g, c.p, c.life, 'soldier', 0); }) },
      { label: 'Pay the exemption', when: (c) => c.life.copper >= 15000, why: 'You cannot afford the exemption.', ok: F('Coin buys you a year of safety and a bad conscience.', { copper: -15000, rep: -3 }) },
      { label: 'Hide in the hills', stat: { k: 'survival', dc: 30 }, ok: F('You slip the recruiters. Your family is grateful, your neighbors not so.', { rep: -6, skills: { survival: 3 } }), fail: F('Dragged back in chains.', { rep: -10, health: -6, infamy: 2 }) },
    ] }),
  ev({ id: 'conf-battle', cat: 'Conflict', title: 'The Battle at the Ford', minAge: 17, maxAge: 55, weight: 18, cooldown: 4, when: (c) => atWar(c.g, c.k.id) && careerIs(c, 'soldier', 'knight', 'general', 'royalGuard'),
    text: (c) => `Your unit holds a river ford for ${c.k.name}. At dawn, the enemy comes in force, banners high, horns blowing.`,
    choices: [
      { label: 'Hold the line', stat: { k: 'power', dc: 40 }, ok: F('Your line holds. You are mentioned in dispatches.', { fame: 5, rep: 5, careerXp: 70, skills: { combat: 4, command: 2 }, health: -10, hist: { text: 'A stubborn defense at a river ford turned back an enemy advance.', sig: 2 } }), fail: F('The line breaks and you are carried from the field wounded.', { health: -28, skills: { combat: 2 }, happiness: -6, careerXp: 20 }) },
      { label: 'Lead a flanking charge', stat: { k: 'leadership', dc: 48 }, ok: F('The flanking charge shatters the enemy. A rout.', { fame: 8, rep: 7, careerXp: 100, skills: { combat: 5, command: 4 }, health: -14, feat: 'Won a decisive battle' }), fail: F('The charge is a disaster.', { health: -34, rep: -4, happiness: -8 }) },
      { label: 'Withdraw with the wounded', ok: F('A quiet mercy. Not all heroes win battles.', { rep: 3, skills: { medicine: 2 }, trait: 'compassionate' }) },
    ] }),
  ev({ id: 'conf-plague', cat: 'Conflict', title: 'The Grey Fever', minAge: 4, maxAge: 99, weight: 25, cooldown: 4, when: (c) => c.k.crisis?.kind === 'plague',
    text: (c) => `The Grey Fever stalks ${c.s.name}. Bells toll for the dead. Doors are marked with chalk crosses.`,
    choices: [
      { label: 'Tend the sick', stat: { k: 'medicine', dc: 35 }, ok: F('You save lives. The town remembers it for generations.', { rep: 8, fame: 3, skills: { medicine: 5 }, health: -8, trait: 'compassionate' }), fail: F('You are infected and barely survive.', { health: -30, skills: { medicine: 2 } }) },
      { label: 'Flee to the countryside', ok: F('You escape with your family, leaving the sick to their fate.', { happiness: -3, rep: -2 }) },
      { label: 'Barricade your home', stat: { k: 'discipline', dc: 30 }, ok: F('You wait it out in isolation.', { happiness: -3 }), fail: F('The sickness finds a way in.', { health: -20 }) },
    ] }),
  ev({ id: 'conf-famine', cat: 'Conflict', title: 'The Hungry Months', minAge: 4, maxAge: 99, weight: 22, cooldown: 4, when: (c) => c.k.crisis?.kind === 'famine',
    text: (c) => `A blight has taken the harvest in ${c.k.name}. Bread prices triple and queues stretch down the street.`,
    choices: [
      { label: 'Share your stores', when: (c) => c.life.copper >= 3000, why: 'You have too little yourself.', ok: F('The neighbors do not forget your generosity.', { copper: -3000, rep: 7, trait: 'kind' }) },
      { label: 'Hoard and profit', ok: F('You do well while others starve. The memory sours.', { copper: 14000, rep: -8, infamy: 3, trait: 'greedy' }) },
      { label: 'Forage in the wild', stat: { k: 'survival', dc: 34 }, ok: F('You feed your household and a few more.', { skills: { survival: 3 }, rep: 2 }), fail: F('Slim pickings and sore feet.', { health: -8 }) },
    ] }),
  ev({ id: 'conf-rebellion', cat: 'Conflict', title: 'Rebellion!', minAge: 15, maxAge: 99, weight: 20, cooldown: 4, when: (c) => c.k.crisis?.kind === 'rebellion',
    text: (c) => `Rebels have seized the granary in ${c.s.name} and raised a ragged banner. The ruler's soldiers are two days away.`,
    choices: [
      { label: 'Join the rebels', ok: F('You march with the rebels, in hope and danger.', { skills: { combat: 2, command: 2 }, rep: -3, infamy: 2, kingdom: { stability: -4 } }) },
      { label: 'Defend the granary for the crown', ok: F('You hold the granary until relief arrives.', { rep: 5, skills: { combat: 2 }, health: -6, kingdom: { stability: 3 } }) },
      { label: 'Mediate a truce', stat: { k: 'diplomacy', dc: 44 }, ok: F('You broker a truce between rebels and magistrate. Blood is spared.', { rep: 8, fame: 3, kingdom: { stability: 6 }, hist: { text: 'A local mediator ended a rebellion without bloodshed.', sig: 2 } }), fail: F('Neither side listens.', { rep: -2 }) },
    ] }),

  // ------------------------------------------------------------------ HISTORY / DISCOVERY
  ev({ id: 'hist-comet', cat: 'History', title: 'The Twin-Tailed Comet', minAge: 8, maxAge: 99, weight: 4, cooldown: 40, hist: 2,
    text: 'A comet with two glowing tails blazes across the sky for nine nights. Astrologers proclaim it an omen for kings and kingdoms.',
    choices: [
      { label: 'Study it with the scholars', ok: F('Your notes on the comet are copied across the realm.', { skills: { scholarship: 3 }, fame: 1 }) },
      { label: 'Treat it as a sign: make a bold move', ok: F('Whether omen or not, boldness pays this time.', { attrs: { luck: 1 }, careerXp: 25, happiness: 3 }) },
      { label: 'Celebrate with your neighbors', ok: F('A night of music beneath strange stars.', { happiness: 6 }) },
    ] }),
  ev({ id: 'hist-tournament', cat: 'History', title: 'The Grand Tournament', minAge: 16, maxAge: 50, weight: 7, cooldown: 10,
    text: (c) => `${c.k.name}'s ruler announces a great tournament. Champions from across the continent will gather; the winner receives a purse and the crown's favor.`,
    choices: [
      { label: 'Enter the joust and melee', stat: { k: 'power', dc: 42 }, ok: F('You advance to the final and win! The crowd erupts.', { fame: 8, rep: 8, copper: 40000, skills: { combat: 4 }, feat: 'Won a grand tournament' }), fail: F('You are unhorsed in the second round.', { health: -10, rep: -1, skills: { combat: 2 } }) },
      { label: 'Enter the archery contest', stat: { k: 'agility', dc: 45 }, ok: F('Your arrow splits the wand. A famous shot.', { fame: 5, rep: 5, copper: 15000 }), fail: F('You miss by a hair.', { happiness: -2 }) },
      { label: 'Spectate and place wagers', ok: F('Some bets win, some lose.', { copper: 2000, skills: { commerce: 1 } }) },
    ] }),
  ev({ id: 'disc-tablet', cat: 'Discovery', title: 'The Buried Tablet', minAge: 12, maxAge: 99, weight: 5, cooldown: 12,
    text: 'While digging a well or foundation, a laborer unearths a stone tablet carved with dwarven runes. It rings faintly when struck.',
    choices: [
      { label: 'Study the runes yourself', stat: { k: 'scholar', dc: 40 }, ok: F('You decipher a passage about a lost Drukhar gate. A sensation in the scholarly world!', { skills: { scholarship: 4 }, fame: 3, item: 'rune-tablet', hist: { text: 'A scholar deciphered a Drukhar tablet hinting at lost world-gates.', sig: 3 }, feat: 'Deciphered a Deepking tablet' }), fail: F('The runes elude you. You pass the tablet to the academy.', { skills: { scholarship: 1 } }) },
      { label: 'Sell it to a collector', ok: F('A tidy sum. The tablet leaves your life forever.', { copper: 18000 }) },
    ] }),
  ev({ id: 'disc-cave', cat: 'Discovery', title: 'The Singing Cave', minAge: 10, maxAge: 70, weight: 5, cooldown: 12,
    text: 'You follow a strange humming into a cave behind a waterfall. Crystals line the walls, resonating with a pure tone.',
    choices: [
      { label: 'Harvest the crystals', ok: F('Mana crystals — valuable and useful.', { item: ['mana-crystal', 'mana-crystal'], copper: 2000 }) },
      { label: 'Listen and meditate', ok: F('The song seems to speak a language you almost understand.', { attrs: { wisdom: 2 }, mastery: 3, skills: { arcana: 2 } }) },
      { label: 'Tell the local lord', ok: F('A royal geologist is dispatched; you are rewarded.', { rep: 3, copper: 6000 }) },
    ] }),
  ev({ id: 'disc-creature', cat: 'Discovery', title: 'A Creature of Legend', minAge: 12, maxAge: 70, weight: 4, cooldown: 20,
    text: 'At dawn, mist parts to reveal a stag of pale gold, antlers like branches of sunlight: a Dawn Kirin. It watches you.',
    choices: [
      { label: 'Approach slowly and bow', ok: F('It touches its brow to yours. A warmth passes through you.', { health: 10, attrs: { luck: 2, wisdom: 1 }, happiness: 10, feat: 'Blessed by a Dawn Kirin' }) },
      { label: 'Sketch it from afar', ok: F('Your sketch is treasured by the scholars of the realm.', { skills: { scholarship: 2 }, attrs: { creativity: 2 }, fame: 2 }) },
      { label: 'Try to capture it', stat: { k: 'survival', dc: 55 }, ok: F('Incredibly, you snare it. It dies within a week; you carry the weight.', { copper: 90000, infamy: 5, happiness: -8, rep: -8 }), fail: F('It bolts and you are trampled.', { health: -18 }) },
    ] }),

  // ------------------------------------------------------------------ DILEMMAS
  ev({ id: 'dil-stranger', cat: 'Dilemma', title: 'The Dying Stranger', minAge: 14, maxAge: 80, weight: 6, cooldown: 10,
    text: 'A wounded traveller collapses at your feet, pressing a sealed letter into your hand: "Deliver to the Lord Regent. Tell no one." He dies before you can reply.',
    choices: [
      { label: 'Deliver the letter', ok: F('The Regent reads it, pales, and pays you well for your silence.', { copper: 20000, rep: 3, item: 'royal-seal', flags: { courtFavor: 1 } }) },
      { label: 'Open the letter', stat: { k: 'intelligence', dc: 30 }, ok: F('The letter reveals a bribery scheme. You hold a powerful secret.', { skills: { diplomacy: 2 }, attrs: { wisdom: 1 }, flags: { courtIntel: 1 }, infamy: 1 }), fail: F('The seal bears a curse: you fall ill for a week.', { health: -12 }) },
      { label: 'Burn it', ok: F('Whatever it was is ash now.', { attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'dil-purse', cat: 'Dilemma', title: 'The Lost Purse', minAge: 8, maxAge: 99, weight: 6, cooldown: 8,
    text: 'You find a plump purse on the road bearing a merchant\'s crest. No one else is about.',
    choices: [
      { label: 'Return it', ok: F('The merchant is overwhelmed with gratitude, and rewards you modestly.', { copper: 1500, rep: 4, trait: 'kind' }) },
      { label: 'Keep it', ok: F('You are richer — and a little smaller inside.', { copper: 9000, rep: -3, trait: 'greedy' }) },
      { label: 'Give it to the temple', ok: F('The priests are pleased.', { rep: 3, skills: { faith: 2 } }) },
    ] }),
  ev({ id: 'dil-witness', cat: 'Dilemma', title: 'A Witness to a Crime', minAge: 14, maxAge: 90, weight: 5, cooldown: 10,
    text: (c) => `Walking home through ${c.s.name}, you witness a local noble's son attacking a servant. He sees you.`,
    choices: [
      { label: 'Testify to the magistrate', ok: F('Justice is partially done. The noble family vows revenge.', { rep: 5, famRep: -2, trait: 'brave' }) },
      { label: 'Intervene directly', stat: { k: 'power', dc: 32 }, ok: F('You drive him off and defend the servant. A story is born.', { rep: 6, fame: 2, health: -4 }), fail: F('His guards beat you roundly.', { health: -16, rep: -1 }) },
      { label: 'Look away', ok: F('Safe, and ashamed.', { happiness: -4, rep: -1 }) },
    ] }),
  ev({ id: 'dil-blackmail', cat: 'Dilemma', title: 'A Letter with No Name', minAge: 20, maxAge: 80, weight: 4, cooldown: 14, when: (c) => c.life.fame >= 10 || classRank(c.p.cls) >= 4,
    text: 'A letter arrives: someone knows your secret and demands payment, or the truth goes public.',
    choices: [
      { label: 'Pay the blackmailer', when: (c) => c.life.copper >= 10000, why: 'You can\'t afford it.', ok: F('The demands will probably return.', { copper: -10000, happiness: -3 }) },
      { label: 'Hunt them down', stat: { k: 'stealth', dc: 38 }, ok: F('You unmask them and turn the tables.', { rep: 3, copper: 8000, skills: { stealth: 2 } }), fail: F('They go public. The scandal is bruising.', { rep: -10, happiness: -8 }) },
      { label: 'Confess before they can expose you', ok: F('Honesty wins grudging respect.', { rep: -2, attrs: { wisdom: 1, charisma: 1 } }) },
    ] }),

  // ------------------------------------------------------------------ OLD AGE & LEGACY
  ev({ id: 'old-reflection', cat: 'Old Age', title: 'The Long Evening', minAge: 60, maxAge: 120, weight: 10, cooldown: 7,
    text: (c) => `Old age has found you in ${c.s.name}. Joints ache; memories crowd the fireside. You think back across your life.`,
    choices: [
      { label: 'Write down your memories', ok: F('A memoir takes shape. Your descendants will treasure it.', { famRep: 3, skills: { scholarship: 2 }, happiness: 5, fame: 1 }) },
      { label: 'Visit old friends and places', ok: F('A long, wistful journey. Many faces are gone; many remain.', { happiness: 6, copper: -3000, health: -2 }) },
      { label: 'Take up a new hobby', ok: F('You discover pleasure in a late-life craft.', { happiness: 6, attrs: { creativity: 1 } }) },
    ] }),
  ev({ id: 'old-health', cat: 'Old Age', title: 'A Health Scare', minAge: 62, maxAge: 120, weight: 9, cooldown: 5,
    text: 'You collapse in the middle of the day. The healer shakes his head: "Rest, or the next fall may be the last."',
    choices: [
      { label: 'Rest and follow the healer\'s advice', ok: F('You slow down, grumbling. It works.', { health: 12, happiness: -2, careerXp: -10 }) },
      { label: 'Ignore it and carry on', stat: { k: 'luck', dc: 50 }, ok: F('Fortune smiles. The pain fades.', { happiness: 2 }), fail: F('Your body punishes the defiance.', { health: -22 }) },
      { label: 'Seek a healing potion or mage', when: (c) => c.life.copper >= 10000, why: 'You lack the coin.', ok: F('Expensive but effective.', { copper: -10000, health: 22 }) },
    ] }),
  ev({ id: 'old-last-journey', cat: 'Old Age', title: 'One Last Journey', minAge: 65, maxAge: 120, weight: 6, cooldown: 12,
    text: 'You still dream of a place you never saw: a mountain, a harbor, the sea beyond the Isles. Your children think you mad.',
    choices: [
      { label: 'Go, whatever the risk', stat: { k: 'survival', dc: 32 }, ok: F('You reach it. The view alone is worth every ache.', { happiness: 14, fame: 1, skills: { survival: 2 } }), fail: F('The road is harder than your memory. You return worn down.', { health: -18, happiness: 4 }) },
      { label: 'Send a messenger in your place', ok: F('A pale substitute.', { happiness: 1, copper: -2000 }) },
    ] }),
  ev({ id: 'leg-heir', cat: 'Legacy', title: 'Choosing an Heir', minAge: 40, maxAge: 120, weight: 9, cooldown: 10, when: (c) => kids(c).length > 0,
    setup: (c) => { c.npc = kids(c).sort((a, b) => a.birthYear - b.birthYear)[0]; },
    text: (c) => `Your thoughts turn to what you will leave behind. ${nm(c)}, your ${c.npc && c.p.childIds[0] === c.npc.id ? 'eldest' : 'child'}, may carry your name and work forward.`,
    choices: [
      { label: 'Spend years mentoring them', ok: F((c) => `${nm(c)} learns from you every day. Their talents sharpen.`, { rel: { trust: 16, respect: 16, familiarity: 14 }, relKind: 'child', famRep: 3 }, (c) => { if (c.npc) { c.npc.attrs.leadership = clamp(c.npc.attrs.leadership + 3); c.npc.attrs.wisdom = clamp(c.npc.attrs.wisdom + 3); } }) },
      { label: 'Set up a trust for them', when: (c) => c.life.copper >= 40000, why: 'You lack the funds.', ok: F((c) => `${nm(c)} will be secure whatever fate brings.`, { copper: -40000, famRep: 2 }, (c) => { if (c.npc) c.npc.copper += 40000; }) },
      { label: 'Let them make their own way', ok: F((c) => `${nm(c)} takes the independence to heart.`, { rel: { respect: 8 }, relKind: 'child' }) },
    ] }),
  ev({ id: 'leg-monument', cat: 'Legacy', title: 'A Monument in Your Name', minAge: 40, maxAge: 120, weight: 5, cooldown: 25, when: (c) => c.life.fame >= 25 && c.life.copper >= 60000,
    text: (c) => `Admirers in ${c.s.name} propose raising a statue in your honor — if you'll contribute to the cost.`,
    choices: [
      { label: 'Fund it generously', ok: F('A statue rises in the square, chiselled by a master.', { copper: -60000, fame: 4, famRep: 6, hist: { text: 'A monument was raised in honor of a living hero.', sig: 2 } }) },
      { label: 'Decline: build a school instead', ok: F('A school, not a statue. Children carry your name forward.', { copper: -50000, famRep: 6, rep: 8, kingdom: { wealth: 1 } }) },
    ] }),
  ev({ id: 'leg-feud', cat: 'Legacy', title: 'The Inheritance Quarrel', minAge: 50, maxAge: 120, weight: 5, cooldown: 15, when: (c) => kids(c).length >= 2 && c.life.copper >= 30000,
    text: 'Your children bicker, thinly veiled, about who will receive what. You overhear a sharp exchange in the corridor.',
    choices: [
      { label: 'Divide your assets evenly now', ok: F('The quarrel softens. Everyone gets something.', { copper: -15000, famRep: 3, happiness: 3 }, (c) => { for (const k of kids(c)) k.copper += Math.round(15000 / kids(c).length); }) },
      { label: 'Name one heir and tell the others', ok: F('A clear decision. Some are bitter.', { famRep: -2, rel: { conflict: 6 } }) },
      { label: 'Say nothing and let them sort it out', ok: F('The rift remains and grows.', { happiness: -4, famRep: -3 }) },
    ] }),
];

void ITEM_BY_ID; void MONSTERS; void ANCIENT_CIVS; void flag; void tw; void relNpc; void coin; void isAlive; void logLife; void addItem;
