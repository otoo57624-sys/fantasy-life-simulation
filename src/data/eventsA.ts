// Event library part A: birth, childhood, education, friendship, family, romance.
import { enroll } from '../engine/career';
import { ev, F, nm, tw, meet, relNpc, married, spouse, kids, coin } from '../engine/eventKit';
import { flag, has } from '../engine/effects';
import { makeChild, marry } from '../engine/family';
import { awaken } from '../engine/magic';
import { classRank } from '../engine/character';
import { fullName, logLife } from '../engine/util';
import { SCHOOL_DEFS } from '../data/magic';
import { RELIGIONS } from '../data/lore';
import type { EventTemplate } from '../engine/effects';

export const EVENTS_A: EventTemplate[] = [
  // ------------------------------------------------------------------ BIRTH
  ev({ id: 'birth-omen', cat: 'Birth', title: 'An Omen at Your Birth', minAge: 0, maxAge: 3, weight: 6, once: true, when: (c) => !!c.p.bloodline || c.p.affinity >= 75 || c.p.rare.length > 0,
    text: (c) => `The night you were born, ${c.p.bloodline ? `the old sigils of ${c.p.bloodline} flickered on the cottage walls` : 'every candle in the house guttered and burned blue'}. The midwife made a warding sign. Your parents argue about whether to speak of it.`,
    choices: [
      { label: 'Keep the omen secret', ok: F('Your family keeps the secret. You grow up quiet and unremarkable on the surface.', { attrs: { wisdom: 1 }, flags: { omenSecret: 1 } }) },
      { label: 'Consult the temple', ok: F('The priests record your birth in the temple annals. A few important people take notice.', { rep: 3, famRep: 2, flags: { omenKnown: 1 } }) },
      { label: 'Seek a hedge-witch\'s counsel', ok: F('The witch peers into your cradle and mutters of "old blood". She leaves a charm of protection.', { attrs: { magicPotential: 2, luck: 1 }, item: 'sealed-letter' }) },
    ] }),
  ev({ id: 'birth-winter', cat: 'Birth', title: 'A Hard Winter', minAge: 0, maxAge: 3, weight: 4, once: true, when: (c) => classRank(c.p.cls) <= 3,
    text: (c) => `A bitter winter grips ${c.s.name}. Your family's stores dwindle and your mother's milk runs thin. Neighbors speak of fever on the road.`,
    choices: [
      { label: 'Your family sells a treasured heirloom for food', ok: F('You survive the winter thanks to the sacrifice. The family is poorer but closer.', { health: 4, happiness: 2, rep: 1 }) },
      { label: 'Ask the village for charity', ok: F('Neighbors share what they can. Your family never forgets the kindness.', { rep: 2, happiness: 1 }) },
      { label: 'Father goes to hunt in the deep woods', stat: { k: 'survival', dc: 28 }, ok: F('Father returns with a stag. You grow up hearing the tale.', { health: 3, flags: { huntedWinter: 1 } }), fail: F('Father returns empty-handed and half-frozen. You fall ill.', { health: -14 }) },
    ] }),
  ev({ id: 'birth-naming', cat: 'Birth', title: 'The Naming Day', minAge: 0, maxAge: 2, weight: 8, once: true,
    text: (c) => `Your family holds a naming rite, as is the custom of ${c.k.name}. The rite of ${RELIGIONS.find((r) => r.id === c.k.religion)?.name ?? 'the local faith'} calls for either a priest's blessing or a quieter family rite beneath the house-tree.`,
    choices: [
      { label: 'A grand blessing by the priests', hint: 'Costs coin', when: (c) => c.p.copper >= 0, ok: F('Incense, bells and a crowded hall. Your name is spoken before the god.', { famRep: 2, attrs: { luck: 1 }, flags: { blessed: 1 } }) },
      { label: 'A quiet family rite', ok: F('Only kin gather. Grandmother whispers a private blessing into your ear.', { happiness: 2, attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'birth-fever', cat: 'Birth', title: 'The Infant Fever', minAge: 0, maxAge: 3, weight: 5, cooldown: 3,
    text: 'A fever strikes the household and you are the smallest and weakest. Your mother has not slept in two nights.',
    choices: [
      { label: 'Summon the healer', stat: { k: 'luck', dc: 30 }, ok: F('The healer brews bitter tea. By morning your forehead is cool.', { health: 3, attrs: { discipline: 1 } }), fail: F('The healer comes too late; you recover slowly and are left frail.', { health: -12, attrs: { strength: -1 } }) },
      { label: 'Pray at the household altar', ok: F('Whether by grace or luck, you pull through. Your family is devout from then on.', { health: -3, attrs: { wisdom: 1 }, flags: { devout: 1 } }) },
    ] }),
  ev({ id: 'birth-crown', cat: 'Birth', title: 'Cradle of the Crown', minAge: 0, maxAge: 3, weight: 10, once: true, when: (c) => c.p.cls === 'royal',
    text: (c) => `A royal child in ${c.k.name} is presented to the court within the month. The nobles count your birth as another strand in the dynasty's web of alliances and rivalries.`,
    choices: [
      { label: 'A magnificent public presentation', ok: F('The people cheer in the square. The court takes note.', { famRep: 4, rep: 3 }) },
      { label: 'A private, tightly guarded affair', ok: F('Safety first: the dynasty guards its newest heir closely.', { attrs: { luck: 1 }, flags: { sheltered: 1 } }) },
    ] }),

  // ------------------------------------------------------------------ CHILDHOOD
  ev({ id: 'child-stray', cat: 'Childhood', title: 'A Wounded Creature', minAge: 4, maxAge: 11, weight: 7, cooldown: 12,
    text: (c) => `Behind the barn in ${c.s.name}, you find a hurt ${c.r.pick(['fox kit', 'owlet', 'stray hound', 'young gryphling', 'lame pony'])}. It looks at you with huge eyes.`,
    choices: [
      { label: 'Nurse it back to health', ok: F('Days of care follow. It limps after you everywhere for a season before wandering back to the wild.', { trait: 'compassionate', attrs: { wisdom: 1 }, happiness: 4 }) },
      { label: 'Fetch a grown-up', ok: F('A grown-up deals with it. You learn when to ask for help.', { attrs: { discipline: 1 } }) },
      { label: 'Leave it be', ok: F('Nature takes its course. You try not to think about it.', { happiness: -2, attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'child-bully', cat: 'Childhood', title: 'The Village Bully', minAge: 6, maxAge: 13, weight: 8, cooldown: 10,
    setup: (c) => meet(c, 'rival', { minEq: 6, maxEq: 14 }),
    text: (c) => `${nm(c)} has been tormenting younger children behind the chapel. Today they have cornered you.`,
    choices: [
      { label: 'Stand and fight', stat: { k: 'power', dc: 16 }, ok: F((c) => `You win more by stubbornness than skill. ${nm(c)} backs down and the whole village hears of it.`, { rep: 2, skills: { combat: 2 }, rel: { respect: 14, conflict: 10 }, relKind: 'rival' }), fail: F((c) => `${nm(c)} wins easily. You limp home with a split lip and a long memory.`, { health: -6, happiness: -4, rel: { conflict: 18 }, relKind: 'rival' }) },
      { label: 'Try to befriend them', stat: { k: 'charisma', dc: 35 }, ok: F((c) => `It turns out ${nm(c)} is lonely beneath the swagger. You become unlikely friends.`, { trait: 'kind', rel: { trust: 14, affection: 12, conflict: -30 }, relKind: 'friend' }), fail: F('They only laugh. You walk away embarrassed.', { happiness: -3 }) },
      { label: 'Run for the elders', ok: F('The elders scold the bully, and he scowls at you afterwards.', { rel: { conflict: 12 }, relKind: 'rival' }) },
    ] }),
  ev({ id: 'child-woods', cat: 'Childhood', title: 'Into the Forbidden Woods', minAge: 6, maxAge: 13, weight: 7, cooldown: 10,
    text: (c) => `Older children dare you to walk to the stone circle at the edge of the woods beyond ${c.s.name} — the one that, they say, hums at night.`,
    choices: [
      { label: 'Accept the dare', stat: { k: 'survival', dc: 14 }, ok: F('You reach the circle. The stones do hum faintly under your palm. You come back with a bright-eyed secret and a coin from an old well.', { rep: 2, skills: { survival: 2 }, attrs: { luck: 1 }, flags: { stoneCircle: 1 }, copper: 300 }), fail: F('You get lost until dusk and are found by a search party. Your father is not amused.', { health: -3, happiness: -3, skills: { survival: 1 } }) },
      { label: 'Refuse and propose a smarter game', ok: F('The others grumble, then follow your lead. Leadership comes naturally to you.', { attrs: { leadership: 1, wisdom: 1 } }) },
    ] }),
  ev({ id: 'child-games', cat: 'Childhood', title: 'Games of Kings and Dragons', minAge: 5, maxAge: 12, weight: 7, cooldown: 8,
    text: 'The village children split into armies for the summer contest of "Kings and Dragons". Both sides want you.',
    choices: [
      { label: 'Lead the Kings', ok: F('You marshal your side with surprising poise. Even the adults laugh and clap.', { attrs: { leadership: 2, charisma: 1 }, skills: { command: 2 } }) },
      { label: 'Play the Dragon', ok: F('You roar, scamper and set the whole green into a frenzy. Exactly the sort of childhood you want.', { attrs: { agility: 2, creativity: 1 }, happiness: 5 }) },
      { label: 'Sit out and sketch the battle', ok: F('The others will not remember who won, but your sketches are the pride of the family wall.', { attrs: { creativity: 2 } }) },
    ] }),
  ev({ id: 'child-theft', cat: 'Childhood', title: 'The Missing Honeycakes', minAge: 5, maxAge: 11, weight: 5, cooldown: 12,
    text: 'The baker\'s window is open. A tray of honeycakes sits steaming. Nobody is looking.',
    choices: [
      { label: 'Take one', stat: { k: 'stealth', dc: 4 }, ok: F('Sweet success. It tastes of guilt and sugar.', { attrs: { agility: 1 }, skills: { stealth: 2 }, happiness: 2 }), fail: F('The baker\'s wife catches you by the ear and drags you home.', { rep: -2, happiness: -3 }) },
      { label: 'Knock and ask to work for one', ok: F('The baker gives you a task and, afterwards, a cake. You earn a favor.', { rep: 2, attrs: { discipline: 1 }, copper: 80 }) },
      { label: 'Walk on', ok: F('Your stomach grumbles, but your conscience is clear.', { attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'child-lore', cat: 'Childhood', title: 'The Old Storyteller', minAge: 5, maxAge: 12, weight: 7, cooldown: 12,
    text: 'An old wanderer pauses at the well and tells stories of the Aurel sky-cities, the Sundering and the Silent Hours. The other children soon drift off, but you stay.',
    choices: [
      { label: 'Ask a hundred questions', ok: F('He chuckles, and tells you where to look in the chapel library. You are changed.', { attrs: { intelligence: 2, wisdom: 1 }, skills: { scholarship: 2 }, trait: 'curious' }) },
      { label: 'Memorize the songs', ok: F('You can recite the Verse of the Sundering from memory.', { attrs: { creativity: 2, charisma: 1 }, skills: { faith: 1 } }) },
    ] }),
  ev({ id: 'child-sparks', cat: 'Magic', title: 'Sparks at Your Fingertips', minAge: 5, maxAge: 12, weight: 14, once: true, when: (c) => !!c.p.school && c.p.affinity >= 15 && !c.life.magic.awakened,
    text: (c) => `Late at night, something odd happens: ${c.p.school ? ({ fire: 'a tiny flame flutters between your fingers', water: 'your washbasin ripples against the still air', wind: 'your hair stirs although the windows are shut', earth: 'pebbles tremble on the sill', lightning: 'static leaps from your blankets', ice: 'frost spreads across the window glass', light: 'a soft glow lingers in your palm', darkness: 'the shadows lean toward you', nature: 'a seed in your pocket sprouts overnight', blood: 'a scratch heals itself and the blood sings', spirit: 'you hear someone who is not there', time: 'a falling cup hangs in the air for a heartbeat', space: 'your hand briefly passes through the wall', void: 'a candle flame simply stops existing', ancient: 'faint glowing runes crawl up your arm' })[c.p.school] : ''}.`,
    choices: [
      { label: 'Tell your parents', ok: F('They are alarmed, then proud. A teacher is quietly sought.', { attrs: { magicPotential: 2 }, rep: 1, flags: { magicKnown: 1 } }) },
      { label: 'Experiment in secret', stat: { k: 'discipline', dc: 28 }, ok: F('Night after night you practice, learning the shape of your gift.', { control: 3, mastery: 3, skills: { arcana: 2 } }), fail: F('A small accident singes a rug. You are caught, but the lesson is learned.', { control: 1, happiness: -3, rep: -1 }) },
      { label: 'Hide it and pretend it never happened', ok: F('You bury the memory. It will surface again.', { attrs: { wisdom: 1 }, flags: { magicHidden: 1 } }) },
    ] }),
  ev({ id: 'edu-first', cat: 'Education', title: 'The First Lessons', minAge: 5, maxAge: 9, weight: 40, once: true,
    text: (c) => `You are old enough to begin learning properly. ${classRank(c.p.cls) >= 5 ? 'Your family could afford a tutor or the royal academy.' : 'Your family can offer the village school or chapel lessons.'} Your parents ask what you want.`,
    choices: [
      { label: 'Attend the village school', ok: F('You learn letters, sums and the chants of the local temple.', { skills: { scholarship: 2 } }, (c) => { enroll(c.g, c.p, c.life, 'village'); }) },
      { label: 'Study at the temple', ok: F('The temple scribes teach you scripture, herb-lore and music.', { skills: { faith: 2, medicine: 1 } }, (c) => { enroll(c.g, c.p, c.life, 'religious'); }) },
      { label: 'A private tutor', when: (c) => classRank(c.p.cls) >= 4, why: 'Your family cannot afford a tutor.', ok: F('A stern tutor drills you daily in logic, rhetoric and history.', { skills: { scholarship: 3 }, attrs: { intelligence: 1 } }, (c) => { enroll(c.g, c.p, c.life, 'tutor'); }) },
      { label: 'The royal academy', when: (c) => classRank(c.p.cls) >= 5, why: 'Reserved for gentry and above.', ok: F('You are enrolled with the sons and daughters of lords.', { skills: { diplomacy: 2 }, rep: 2 }, (c) => { enroll(c.g, c.p, c.life, 'royal'); }) },
      { label: 'Skip school and help at home', ok: F('You work beside your parents and learn a different kind of lesson.', { skills: { survival: 2, craft: 1 }, attrs: { discipline: 1 }, flags: { eduDeclined: 1 } }) },
    ] }),
  ev({ id: 'child-chores', cat: 'Childhood', title: 'The Harvest Rush', minAge: 6, maxAge: 14, weight: 6, cooldown: 9, when: (c) => classRank(c.p.cls) <= 3,
    text: 'Storm clouds gather before harvest and every pair of hands is needed. Your friends are going swimming at the river.',
    choices: [
      { label: 'Work through the day', ok: F('You are exhausted, but your father quietly gives you the first loaf from the oven.', { attrs: { discipline: 2, strength: 1 }, happiness: -1, rep: 1 }) },
      { label: 'Slip away to the river', ok: F('The swim is glorious. The scolding that follows is less so.', { happiness: 4, attrs: { agility: 1 }, rep: -1, trait: 'rebellious' }) },
    ] }),

  // ------------------------------------------------------------------ EDUCATION
  ev({ id: 'edu-exam', cat: 'Education', title: 'Examination Day', minAge: 8, maxAge: 40, weight: 12, cooldown: 4, when: (c) => c.life.edu.path !== 'none',
    text: (c) => `The examiners from ${c.life.edu.school} are in town. Today's test counts toward your standing, and everyone is nervous.`,
    choices: [
      { label: 'Study all night', stat: { k: 'intelligence', dc: 40 }, ok: F('You ace the examination and the masters nod in approval.', { rep: 3, skills: { scholarship: 3 }, attrs: { intelligence: 1 }, flags: { topScholar: 1 } }), fail: F('You blank on the hardest question. The lesson: sleep matters.', { happiness: -4, skills: { scholarship: 1 } }) },
      { label: 'Trust your instincts', stat: { k: 'wisdom', dc: 45 }, ok: F('Your gut guides you well. A decent mark.', { skills: { scholarship: 2 } }), fail: F('Instinct fails you. You scrape through.', { happiness: -2 }) },
      { label: 'Copy from a clever classmate', stat: { k: 'stealth', dc: 30 }, ok: F('You get away with it, but it nags at you.', { rep: 1, trait: 'rebellious', infamy: 1 }), fail: F('Caught red-handed! Shame and a fine.', { rep: -6, happiness: -6, copper: -1500 }) },
    ] }),
  ev({ id: 'edu-teacher', cat: 'Education', title: 'A Teacher Takes Notice', minAge: 8, maxAge: 35, weight: 9, cooldown: 12, when: (c) => c.life.edu.path !== 'none',
    setup: (c) => meet(c, 'teacher', { minEq: 35, maxEq: 62, careerId: 'scholar' }),
    text: (c) => `${nm(c)}, a respected instructor at ${c.life.edu.school}, keeps you after class. "You have the makings of something," they say. "If you are willing to work."`,
    choices: [
      { label: 'Accept their mentorship', ok: F((c) => `${nm(c)} pushes you relentlessly, and you flourish.`, { skills: { scholarship: 4 }, attrs: { intelligence: 2, discipline: 1 }, rel: { respect: 20, trust: 15, familiarity: 15 }, relKind: 'mentor' }) },
      { label: 'Politely decline', ok: F('You prefer to find your own way.', { attrs: { wisdom: 1 }, rel: { respect: 3 }, relKind: 'teacher' }) },
    ] }),
  ev({ id: 'edu-rival', cat: 'Education', title: 'The Academic Rival', minAge: 10, maxAge: 30, weight: 7, cooldown: 14, when: (c) => c.life.edu.path !== 'none',
    setup: (c) => meet(c, 'rival', { minEq: 12, maxEq: 26 }),
    text: (c) => `${nm(c)} has bested you in three debates in a row and is not shy about it. The class waits to see what you will do.`,
    choices: [
      { label: 'Challenge them to a public debate', stat: { k: 'diplomacy', dc: 30 }, ok: F((c) => `You win the debate with a clever flourish. ${nm(c)} grudgingly shakes your hand.`, { rep: 3, skills: { diplomacy: 3 }, rel: { respect: 14, conflict: 6 }, relKind: 'rival' }), fail: F('You stumble badly and the room titters.', { rep: -2, happiness: -4, rel: { conflict: 14 }, relKind: 'rival' }) },
      { label: 'Study with them', ok: F('Rivalry becomes friendship, then alliance. You learn from each other.', { skills: { scholarship: 2 }, rel: { trust: 14, affection: 10, conflict: -25 }, relKind: 'friend' }) },
    ] }),
  ev({ id: 'edu-forbidden-shelf', cat: 'Education', title: 'The Locked Shelf', minAge: 12, maxAge: 40, weight: 6, cooldown: 15, when: (c) => c.life.edu.path !== 'none' && has(c, 'curious'),
    text: 'The academy library has a shelf behind an iron grille — "Dangerous Knowledge". You happen to be the only student with a key-shaped scratch on a stolen pass.',
    choices: [
      { label: 'Sneak in at night', stat: { k: 'stealth', dc: 32 }, ok: F('You read for an hour by candlelight. Some pages you will never unsee.', { forbidden: 6, skills: { scholarship: 3, arcana: 2 }, infamy: 1 }), fail: F('The librarian\'s cat gives you away. Detention for a month.', { rep: -4, happiness: -3 }) },
      { label: 'Report the lock as faulty', ok: F('Staff are impressed by your honesty.', { rep: 3 }) },
    ] }),
  ev({ id: 'edu-fieldtrip', cat: 'Discovery', title: 'The Field Trip', minAge: 10, maxAge: 40, weight: 6, cooldown: 12, when: (c) => c.life.edu.path !== 'none',
    text: 'Your class travels to a nearby ruin to catalogue carvings. Midway through the day you notice an unusual symbol that no one else has seen.',
    choices: [
      { label: 'Report it to the teacher', ok: F('Your teacher stares, then blanches with excitement. The finding is recorded under your name.', { rep: 3, skills: { scholarship: 3 }, fame: 1 }) },
      { label: 'Copy it privately', stat: { k: 'intelligence', dc: 45 }, ok: F('You decipher a fragment of Aurel text years before anyone else.', { skills: { scholarship: 4 }, attrs: { wisdom: 1 }, flags: { aurelNote: 1 } }), fail: F('The drawing is wrong. A pity.', { happiness: -1 }) },
    ] }),
  ev({ id: 'edu-tavern', cat: 'Dilemma', title: 'The Tavern Calls', minAge: 15, maxAge: 35, weight: 6, cooldown: 8, when: (c) => c.life.edu.path !== 'none',
    text: 'Friends invite you to a tavern where a famous adventurer is telling tales — the night before a big lecture.',
    choices: [
      { label: 'Go and revel', ok: F('A glorious night. You wake with a pounding head and a fresh friendship.', { happiness: 6, rep: -1, skills: { diplomacy: 1 } }) },
      { label: 'Study instead', ok: F('You pass up the revelry. Your marks reflect it.', { skills: { scholarship: 2 }, attrs: { discipline: 1 } }) },
    ] }),

  // ------------------------------------------------------------------ FRIENDSHIP
  ev({ id: 'friend-kindred', cat: 'Friendship', title: 'A Kindred Spirit', minAge: 8, maxAge: 70, weight: 10, cooldown: 6,
    setup: (c) => meet(c, 'friend'),
    text: (c) => `You meet ${nm(c)}, ${c.npc ? c.npc.traits.join(' and ') : 'curious'}, and the conversation never seems to stop. Something clicks.`,
    choices: [
      { label: 'Invite them to share a meal', ok: F((c) => `${nm(c)} accepts. By evening you are trading secrets.`, { rel: { trust: 14, affection: 14, familiarity: 18 }, relKind: 'friend', happiness: 4 }) },
      { label: 'Exchange letters', ok: F('A steady correspondence follows, the beginning of a long friendship.', { rel: { familiarity: 10, respect: 8 }, relKind: 'friend', attrs: { intelligence: 1 } }) },
      { label: 'Keep your distance', ok: F('You are polite but guarded.', { rel: { familiarity: 3 }, attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'friend-betrayal', cat: 'Friendship', title: 'A Secret Told', minAge: 12, maxAge: 60, weight: 6, cooldown: 12, when: (c) => c.life.relations.some((r) => r.kind === 'friend' && r.trust > 40),
    setup: (c) => { c.npc = relNpc(c, ['friend']); },
    text: (c) => `You discover that ${nm(c)} told someone your most private secret — and the whole street seems to know.`,
    choices: [
      { label: 'Confront them', ok: F((c) => `${nm(c)} confesses tearfully. It was a stupid mistake. Trust is damaged but not destroyed.`, { rel: { trust: -18, conflict: 14, respect: 4 }, happiness: -3 }) },
      { label: 'Forgive immediately', ok: F((c) => `You forgive ${nm(c)} before they even finish. The bond deepens, strangely.`, { rel: { trust: 6, affection: 10 }, trait: 'compassionate' }) },
      { label: 'Cut them out of your life', ok: F((c) => `You do not speak to ${nm(c)} again.`, { rel: { trust: -40, affection: -30, conflict: 30 }, relKind: 'rival', attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'friend-loan', cat: 'Friendship', title: 'A Friend in Need', minAge: 16, maxAge: 70, weight: 7, cooldown: 8, when: (c) => c.life.relations.some((r) => r.kind === 'friend'),
    setup: (c) => { c.npc = relNpc(c, ['friend']); },
    text: (c) => `${nm(c)} is in trouble with a moneylender and asks you for ${coin(0, 60) / 100} silver. They swear they will pay you back.`,
    choices: [
      { label: 'Lend the money', when: (c) => c.life.copper >= 6000, why: 'You cannot afford it.', ok: F((c) => `${nm(c)} is deeply grateful. Months later, the money comes back — with a gift.`, { copper: -6000, rel: { trust: 14, affection: 12, respect: 8 } }, (c) => { if (c.r.chance(0.7)) { c.life.copper += 6600; return ['Repaid: +66s']; } c.life.copper += 0; return ['They never repaid.']; }) },
      { label: 'Offer advice instead', ok: F((c) => `${nm(c)} grumbles but follows your plan.`, { rel: { respect: 5 }, skills: { commerce: 1 } }) },
      { label: 'Decline', ok: F((c) => `${nm(c)} is hurt, though they pretend otherwise.`, { rel: { trust: -8, affection: -6 } }) },
    ] }),
  ev({ id: 'friend-festival', cat: 'Friendship', title: 'The Midsummer Festival', minAge: 8, maxAge: 80, weight: 9, cooldown: 4,
    text: (c) => `${c.s.name} erupts into color for the Midsummer Festival. Bonfires, dancing and a minstrel contest light the night.`,
    choices: [
      { label: 'Enter the minstrel contest', stat: { k: 'creativity', dc: 40 }, ok: F('You win a ribbon and a round of applause.', { rep: 3, fame: 1, happiness: 6, attrs: { charisma: 1 } }), fail: F('Your voice cracks. The crowd is kind, mostly.', { happiness: -2 }) },
      { label: 'Dance until dawn', ok: F('Every limb aches in the morning and you wouldn\'t trade it.', { happiness: 6, attrs: { agility: 1 } }) },
      { label: 'Share a quiet cup with an old friend', ok: F('Fire crackles. Nothing is said, and it is perfect.', { happiness: 4, attrs: { wisdom: 1 } }) },
    ] }),
  ev({ id: 'friend-duel', cat: 'Friendship', title: 'The Rival\'s Challenge', minAge: 15, maxAge: 55, weight: 6, cooldown: 10, when: (c) => c.life.relations.some((r) => r.kind === 'rival'),
    setup: (c) => { c.npc = relNpc(c, ['rival']); },
    text: (c) => `${nm(c)} meets you in the market square: "A contest. Settle it once and for all." A crowd gathers.`,
    choices: [
      { label: 'Duel with swords', stat: { k: 'power', dc: 30 }, ok: F((c) => `You win. ${nm(c)} yields with a bow, and the crowd roars.`, { rep: 3, fame: 2, skills: { combat: 3 }, rel: { respect: 14, conflict: -15 } }), fail: F((c) => `${nm(c)} outclasses you and your pride bleeds more than your arm.`, { health: -10, rep: -3, rel: { conflict: 10 } }) },
      { label: 'Propose a contest of wits', stat: { k: 'intelligence', dc: 40 }, ok: F((c) => `You outplay ${nm(c)} at riddles. The grudge softens into rivalry.`, { rep: 2, rel: { respect: 12, conflict: -20 } }), fail: F('They solve the riddle first and you lose face.', { rep: -2 }) },
      { label: 'Refuse and walk away', ok: F('Some say you are wise. Others whisper otherwise.', { rep: -1, attrs: { discipline: 1 } }) },
    ] }),

  // ------------------------------------------------------------------ FAMILY
  ev({ id: 'fam-argument', cat: 'Family', title: 'The Argument', minAge: 13, maxAge: 22, weight: 9, cooldown: 7,
    setup: (c) => { c.npc = relNpc(c, ['father', 'mother']); },
    when: (c) => !!relNpc(c, ['father', 'mother']),
    text: (c) => `${nm(c)} wants you to follow their trade. You want something else. Words are exchanged at the supper table that cannot be taken back.`,
    choices: [
      { label: 'Stand your ground', ok: F((c) => `You storm out. ${nm(c)} does not speak to you for weeks.`, { rel: { conflict: 18, respect: 5, affection: -6 }, attrs: { leadership: 1 }, trait: 'rebellious' }) },
      { label: 'Compromise', ok: F((c) => `You and ${nm(c)} work out a path that satisfies you both.`, { rel: { trust: 8, respect: 8 }, attrs: { wisdom: 1 }, skills: { diplomacy: 2 } }) },
      { label: 'Give in', ok: F('You obey, but a piece of you resents it.', { happiness: -6, rel: { respect: 4 }, attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'fam-sibling-trouble', cat: 'Family', title: 'Your Sibling\'s Trouble', minAge: 12, maxAge: 60, weight: 8, cooldown: 10, when: (c) => !!relNpc(c, ['sibling']),
    setup: (c) => { c.npc = relNpc(c, ['sibling']); },
    text: (c) => `${nm(c)} is in trouble — a gambling debt, a spurned noble, or just plain foolishness. Word comes that the watch is looking for them.`,
    choices: [
      { label: 'Hide them for a while', stat: { k: 'stealth', dc: 28 }, ok: F((c) => `You smuggle ${nm(c)} out of town. They will remember it forever.`, { rel: { trust: 20, affection: 15 }, rep: -1 }), fail: F('The watch finds you both. A fine and a night in the cell.', { copper: -4000, rep: -4, rel: { trust: 8 } }) },
      { label: 'Pay what is owed', when: (c) => c.life.copper >= 8000, why: 'You cannot afford it.', ok: F((c) => `You settle the debt. ${nm(c)} swears reform.`, { copper: -8000, rel: { affection: 14, trust: 10 } }) },
      { label: 'Let them face the consequences', ok: F((c) => `${nm(c)} learns a hard lesson, and thinks you cold.`, { rel: { affection: -10, trust: -6, conflict: 10 }, attrs: { discipline: 1 } }) },
    ] }),
  ev({ id: 'fam-parent-ill', cat: 'Family', title: 'A Parent Falls Ill', minAge: 16, maxAge: 60, weight: 7, cooldown: 8, when: (c) => !!relNpc(c, ['father', 'mother']),
    setup: (c) => { c.npc = relNpc(c, ['father', 'mother']); },
    text: (c) => `${nm(c)} has fallen seriously ill, with a cough that will not lift. The healers in ${c.s.name} are expensive.`,
    choices: [
      { label: 'Pay for the best healer', when: (c) => c.life.copper >= 20000, why: 'You cannot afford a great healer.', ok: F((c) => `${nm(c)} recovers, thanks to you.`, { copper: -20000, rel: { affection: 18, trust: 14, respect: 10 }, happiness: 3 }) },
      { label: 'Nurse them yourself', stat: { k: 'medicine', dc: 25 }, ok: F((c) => `Weeks of poultices later, ${nm(c)} is on their feet again.`, { skills: { medicine: 3 }, rel: { affection: 16, trust: 12 } }), fail: F((c) => `Your best efforts are not enough. ${nm(c)} grows frailer.`, { happiness: -6, rel: { affection: 6 } }) },
      { label: 'Visit when you can', ok: F('The visits are brief and bring guilt.', { happiness: -2, rel: { affection: -3 } }) },
    ] }),
  ev({ id: 'fam-newborn', cat: 'Family', title: 'A Child Is Born', weight: 1000, minAge: 14, when: (c) => flag(c, 'newborn') > 0,
    setup: (c) => { const id = flag(c, 'newborn') - 1; c.npc = c.g.people[id]; c.life.flags.newborn = 0; },
    text: (c) => `${spouse(c)?.first ?? 'Your partner'} has given birth to ${c.npc ? `a ${c.npc.gender === 'male' ? 'son' : c.npc.gender === 'female' ? 'daughter' : 'child'}` : 'a child'}. The house fills with a new sound.`,
    choices: [
      { label: 'Name the child for an ancestor', ok: F((c) => `${nm(c)} bears an old family name. Elders nod approvingly.`, { famRep: 2, happiness: 6 }) },
      { label: 'Name the child for a hero of legend', ok: F((c) => `${nm(c)} is named for a legend, and grows up with big shoes to fill.`, { happiness: 6 }) },
      { label: 'Let your partner choose the name', ok: F((c) => `${nm(c)}'s name is a surprise to everyone, and perfect.`, { happiness: 7 }) },
    ] }),
  ev({ id: 'fam-child-trouble', cat: 'Family', title: 'Your Child\'s Mischief', minAge: 20, maxAge: 80, weight: 7, cooldown: 7, when: (c) => kids(c).some((k) => c.year - k.birthYear >= 4 && c.year - k.birthYear <= 18),
    setup: (c) => { c.npc = kids(c).find((k) => c.year - k.birthYear >= 4); },
    text: (c) => `${nm(c)} has been caught sneaking out and telling tall tales. The neighbors are watching to see how you will respond.`,
    choices: [
      { label: 'Firm discipline', ok: F((c) => `${nm(c)} sulks but learns. A responsible child grows.`, { rel: { respect: 10, affection: -4 }, relKind: 'child', attrs: { discipline: 1 } }) },
      { label: 'Gentle talk and understanding', ok: F((c) => `You talk long into the night. ${nm(c)} confesses what troubled them.`, { rel: { trust: 14, affection: 10 }, relKind: 'child', trait: 'compassionate' }) },
      { label: 'Teach by example: take them along on your work', ok: F((c) => `${nm(c)} is wide-eyed. You have a little apprentice now.`, { rel: { familiarity: 14, respect: 8 }, relKind: 'child', famRep: 1 }) },
    ] }),
  ev({ id: 'fam-reunion', cat: 'Family', title: 'The Family Gathering', minAge: 14, maxAge: 99, weight: 7, cooldown: 6, when: (c) => c.life.relations.filter((r) => ['father', 'mother', 'sibling', 'relative', 'child'].includes(r.kind)).length >= 2,
    text: 'Relatives from three villages descend upon the family hearth for the annual feast. Old jokes, older grudges.',
    choices: [
      { label: 'Host with generosity', ok: F('You spend freely and the evening is warm.', { copper: -3000, famRep: 2, happiness: 5, rep: 2 }) },
      { label: 'Keep the peace between feuding aunts', stat: { k: 'diplomacy', dc: 30 }, ok: F('Through patience you bring the aunts to a truce. Family legend.', { famRep: 3, skills: { diplomacy: 2 } }), fail: F('You get caught in the crossfire.', { happiness: -3 }) },
      { label: 'Slip away early', ok: F('You skip the drama and enjoy a quiet evening.', { happiness: 1 }) },
    ] }),
  ev({ id: 'fam-mourning', cat: 'Family', title: 'A Death in the Family', minAge: 10, maxAge: 99, weight: 1000, cooldown: 1, when: (c) => flag(c, 'mourn') > 0,
    setup: (c) => { c.npc = c.g.people[flag(c, 'mourn') - 1]; c.life.flags.mourn = 0; },
    text: (c) => `${c.npc ? fullName(c.npc) : 'A loved one'} has passed. The family gathers beneath grey skies. A ${c.p.traits.includes('loyal') ? 'deep, aching' : 'heavy'} silence fills the house.`,
    choices: [
      { label: 'Give the eulogy', ok: F((c) => `Your words honor ${nm(c)}. Many weep, and many remember.`, { rep: 2, attrs: { charisma: 1, wisdom: 1 }, happiness: -3 }) },
      { label: 'Mourn in private', ok: F('You grieve alone. Time softens the edge.', { happiness: -5, attrs: { wisdom: 1 } }) },
      { label: 'Honor them by taking up their unfinished work', ok: F((c) => `You take up what ${nm(c)} left behind. It gives you purpose.`, { happiness: 2, attrs: { discipline: 2 }, famRep: 1 }) },
    ] }),

  // ------------------------------------------------------------------ ROMANCE & MARRIAGE
  ev({ id: 'rom-meet', cat: 'Romance', title: 'A Spark', minAge: 16, maxAge: 60, weight: 9, cooldown: 5, when: (c) => c.p.spouseId === null || !married(c),
    setup: (c) => meet(c, 'friend', { minEq: 16, maxEq: 45 }),
    text: (c) => `At a ${c.r.pick(['harvest dance', 'temple festival', 'market stall', 'guildhall banquet', 'lantern fair'])}, you lock eyes with ${nm(c)}. They smile, as though they have been waiting.`,
    choices: [
      { label: 'Ask them to walk with you', stat: { k: 'charisma', dc: 35 }, ok: F((c) => `The walk becomes a long evening. ${nm(c)} agrees to see you again.`, { rel: { affection: 22, familiarity: 16, trust: 10 }, relKind: 'lover', happiness: 6 }), fail: F('They politely decline, leaving you with burning cheeks.', { happiness: -3 }) },
      { label: 'Send an anonymous gift', ok: F((c) => `${nm(c)} is charmed and intrigued, and soon guesses the sender.`, { copper: -2500, rel: { affection: 10, familiarity: 8 }, relKind: 'friend' }) },
      { label: 'Let the moment pass', ok: F('You wonder for years what might have been.', { happiness: -1 }) },
    ] }),
  ev({ id: 'rom-courtship', cat: 'Romance', title: 'Courting Season', minAge: 17, maxAge: 55, weight: 8, cooldown: 5, when: (c) => !married(c) && c.life.relations.some((r) => r.kind === 'lover'),
    setup: (c) => { c.npc = relNpc(c, ['lover']); },
    text: (c) => `${nm(c)} and you have grown close. Their family invites you to dinner — an important night, and everyone knows it.`,
    choices: [
      { label: 'Bring a thoughtful gift', ok: F((c) => `${nm(c)}'s mother softens. The evening goes well.`, { copper: -3000, rel: { affection: 14, trust: 10, respect: 12 } }) },
      { label: 'Be yourself, whatever happens', stat: { k: 'charisma', dc: 38 }, ok: F((c) => `You charm the table. ${nm(c)} squeezes your hand.`, { rel: { affection: 16, trust: 14 }, happiness: 5 }), fail: F((c) => `You make an unfortunate remark. ${nm(c)} laughs it off, but the table is cold.`, { rel: { respect: -5 } }) },
    ] }),
  ev({ id: 'rom-wedding', cat: 'Romance', title: 'The Wedding', minAge: 14, weight: 1000, cooldown: 1, when: (c) => flag(c, 'justMarried') > 0,
    setup: (c) => { c.npc = spouse(c); c.life.flags.justMarried = 0; },
    text: (c) => `Today you wed ${nm(c)} in ${c.s.name}. The families gather. ${c.p.cls === 'royal' || c.p.cls === 'noble' ? 'The court watches for political meaning in every gesture.' : 'The village has been baking for days.'}`,
    choices: [
      { label: 'A lavish ceremony', when: (c) => c.life.copper >= 40000, why: 'You cannot afford a lavish wedding.', ok: F('Songs, a hundred guests and a toast that goes on for an hour.', { copper: -40000, famRep: 4, rep: 4, happiness: 8, rel: { affection: 8 } }) },
      { label: 'A modest ceremony', ok: F('Simple vows, warm bread and honest laughter.', { copper: -6000, happiness: 7, rel: { trust: 8, affection: 8 } }) },
      { label: 'Elope at dawn', ok: F('You run off before anyone can object. It is thrilling and slightly scandalous.', { happiness: 6, rep: -2, trait: 'rebellious', rel: { trust: 10, affection: 12 } }) },
    ] }),
  ev({ id: 'rom-strain', cat: 'Romance', title: 'Strain at Home', minAge: 20, maxAge: 99, weight: 7, cooldown: 7, when: (c) => married(c),
    setup: (c) => { c.npc = spouse(c); },
    text: (c) => `Lately ${nm(c)} and you seem to be speaking past each other. The long hours, the unspoken worries... something must give.`,
    choices: [
      { label: 'Talk honestly, however hard', stat: { k: 'wisdom', dc: 32 }, ok: F((c) => `You and ${nm(c)} talk until dawn. Wounds are named and begin to heal.`, { rel: { trust: 14, affection: 12, conflict: -20 }, happiness: 4 }), fail: F((c) => `The conversation turns into another quarrel. ${nm(c)} sleeps elsewhere.`, { rel: { conflict: 12, affection: -6 }, happiness: -4 }) },
      { label: 'Plan a journey together', when: (c) => c.life.copper >= 8000, why: 'You cannot afford a trip.', ok: F((c) => `A week away does wonders. ${nm(c)} laughs again.`, { copper: -8000, rel: { affection: 14, familiarity: 8, conflict: -14 }, happiness: 6 }) },
      { label: 'Throw yourself into work', ok: F('The silence grows. Your work gains, your home loses.', { careerXp: 18, rel: { affection: -8, trust: -4 }, happiness: -3 }) },
    ] }),
  ev({ id: 'rom-grief', cat: 'Romance', title: 'Widowhood', minAge: 20, weight: 1000, cooldown: 1, when: (c) => flag(c, 'widowed') > 0,
    setup: (c) => { c.npc = c.g.people[flag(c, 'widowed') - 1]; c.life.flags.widowed = 0; },
    text: (c) => `${c.npc ? fullName(c.npc) : 'Your beloved'} is gone. The bed is cold and the house too large.`,
    choices: [
      { label: 'Grieve for a long season', ok: F('You let yourself break, and then slowly mend.', { happiness: -10, attrs: { wisdom: 2 } }) },
      { label: 'Bury yourself in work', ok: F('Work is merciful. It does not ask how you are.', { careerXp: 25, happiness: -6, attrs: { discipline: 1 } }) },
      { label: 'Lean on friends and family', ok: F('They carry you for a time. You will remember that.', { happiness: -4, rel: { trust: 6, affection: 6 } }) },
    ] }),
  ev({ id: 'rom-rival-suitor', cat: 'Romance', title: 'A Rival for Their Heart', minAge: 17, maxAge: 50, weight: 6, cooldown: 12, when: (c) => !married(c) && c.life.relations.some((r) => r.kind === 'lover'),
    setup: (c) => { c.npc = relNpc(c, ['lover']); },
    text: (c) => `A wealthy, well-dressed suitor has begun to court ${nm(c)}. Bouquets arrive daily, and ${nm(c)} is torn.`,
    choices: [
      { label: 'Compete with a grand gesture', when: (c) => c.life.copper >= 12000, why: 'Grand gestures cost money.', ok: F((c) => `Your gesture wins ${nm(c)}'s heart. The suitor retreats, smoldering.`, { copper: -12000, rel: { affection: 20, trust: 8 } }) },
      { label: 'Trust their heart', ok: F((c) => `${nm(c)} chooses you because you did not need to be chosen.`, { rel: { trust: 18, respect: 14 }, attrs: { wisdom: 1 } }) },
      { label: 'Challenge the suitor', stat: { k: 'power', dc: 34 }, ok: F('You humiliate the suitor. A little brutish, a lot effective.', { rep: -2, rel: { affection: 8 }, trait: 'arrogant' }), fail: F('He bests you in front of everyone.', { rep: -4, happiness: -6, health: -6 }) },
    ] }),

  // ------------------------------------------------------------------ MAGIC AWAKENING
  ev({ id: 'magic-awakening', cat: 'Magic', title: 'The Awakening', minAge: 10, maxAge: 18, weight: 1000, once: true, when: (c) => !!c.p.school && flag(c, 'awakenReady') > 0 && !c.life.magic.awakened,
    text: (c) => `It happens in the middle of an ordinary day: the world slows, and you feel ${c.p.school ? SCHOOL_DEFS[c.p.school].name.toLowerCase() : ''} power course through you like a second heartbeat. Your Awakening has come.`,
    choices: [
      { label: 'Embrace it', ok: F('You let the power flow and, through bruises and wonder, learn to hold it.', { mastery: 4, control: 2, happiness: 6 }, (c) => { awaken(c.g, c.p, c.life); c.life.flags.awakenReady = 0; }) },
      { label: 'Seek a teacher at once', ok: F('You find an elder mage who recognizes the signs. A good start.', { mastery: 6, control: 4, skills: { arcana: 3 } }, (c) => { awaken(c.g, c.p, c.life); c.life.flags.awakenReady = 0; }) },
      { label: 'Conceal and suppress it', stat: { k: 'discipline', dc: 45 }, ok: F('You press the power down for now. It will wait.', { attrs: { discipline: 2 } }, (c) => { awaken(c.g, c.p, c.life); c.life.flags.awakenReady = 0; }), fail: F('It bursts out at the worst moment: a scene.', { rep: -3, control: -1, happiness: -4 }, (c) => { awaken(c.g, c.p, c.life); c.life.flags.awakenReady = 0; }) },
    ] }),
];

// referenced to silence unused import checks for helper modules used in dynamic data
void makeChild; void marry; void logLife; void tw;
