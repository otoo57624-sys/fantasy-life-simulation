// ---------------------------------------------------------------------------
// Etheria i18n — English / Thai
//
// วิธีใช้: เขียนข้อความภาษาอังกฤษเดิมเป็น "คีย์" แล้วห่อด้วย t('English text')
//   t('Save now')                          -> "บันทึกตอนนี้" (เมื่อเลือกภาษาไทย)
//   t('Age {n}', { n: 20 })                -> "อายุ 20"
// ถ้าข้อความไหนยังไม่มีคำแปลใน TH ด้านล่าง ระบบจะแสดงภาษาอังกฤษเดิมให้อัตโนมัติ
// ดังนั้นเพิ่มคำแปลทีละหน้าได้เรื่อยๆ โดยเกมไม่พัง
// ---------------------------------------------------------------------------

import { TH_PAGES } from './i18n.pages';
import { TH_DATA } from './i18n.data';

export type Lang = 'en' | 'th';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'th', label: 'ไทย' },
];
export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'th';

let current: Lang = 'en';
export const getLang = (): Lang => current;
/** ตั้งค่าภาษาปัจจุบัน (ตัวแปรในหน่วยความจำเท่านั้น — เรียกตอน render ได้) */
export function setLang(l: Lang) { current = l; }
/** อัปเดต <html lang> และคลาส lang-th สำหรับฟอนต์ไทย */
export function syncDom(l: Lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = l;
  document.body.classList.toggle('lang-th', l === 'th');
}

export function t(key: string | null | undefined, vars?: Record<string, string | number>): string {
  const k = key ?? '';
  let s = current === 'th' ? (TH[k] ?? k) : k;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return s;
}

const TH: Record<string, string> = {
  // ---- navigation / pages
  Overview: 'ภาพรวม', Character: 'ตัวละคร', Family: 'ครอบครัว', Relationships: 'ความสัมพันธ์', Career: 'อาชีพ', Magic: 'เวทมนตร์',
  Inventory: 'คลังสิ่งของ', 'World Map': 'แผนที่โลก', Map: 'แผนที่', Adventure: 'การผจญภัย', Kingdoms: 'อาณาจักร', History: 'ประวัติศาสตร์',
  Achievements: 'ความสำเร็จ', Codex: 'สารานุกรม', Settings: 'ตั้งค่า',

  // ---- life stages
  Infancy: 'วัยทารก', Childhood: 'วัยเด็ก', Adolescence: 'วัยรุ่น', 'Young Adulthood': 'วัยหนุ่มสาว', Adulthood: 'วัยผู้ใหญ่', 'Middle Age': 'วัยกลางคน', 'Old Age': 'วัยชรา',

  // ---- event categories
  Birth: 'กำเนิด', Education: 'การศึกษา', Friendship: 'มิตรภาพ', Romance: 'ความรัก', Politics: 'การเมือง', Religion: 'ศาสนา', Economics: 'เศรษฐกิจ',
  Conflict: 'ความขัดแย้ง', Discovery: 'การค้นพบ', Dilemma: 'ทางสองแพร่ง', Legacy: 'มรดก', Action: 'การกระทำ',

  // ---- attributes / traits / classes / gender / government
  intelligence: 'สติปัญญา', strength: 'พละกำลัง', agility: 'ความคล่องแคล่ว', wisdom: 'ภูมิปัญญา', charisma: 'เสน่ห์', creativity: 'ความคิดสร้างสรรค์',
  discipline: 'วินัย', luck: 'โชค', leadership: 'ภาวะผู้นำ', magicPotential: 'ศักยภาพเวทมนตร์', 'Magic pot.': 'ศักยภาพเวทมนตร์',
  brave: 'กล้าหาญ', curious: 'ช่างสงสัย', ambitious: 'ทะเยอทะยาน', kind: 'ใจดี', ruthless: 'โหดเหี้ยม', intelligent: 'ฉลาด', greedy: 'โลภ', loyal: 'ภักดี',
  cautious: 'ระมัดระวัง', charismatic: 'มีเสน่ห์', rebellious: 'ขบถ', disciplined: 'มีวินัย', compassionate: 'เมตตา', arrogant: 'หยิ่งยโส', mysterious: 'ลึกลับ',
  outcast: 'ผู้ถูกขับไล่', peasant: 'ชาวนา', commoner: 'สามัญชน', artisan: 'ช่างฝีมือ', merchant: 'พ่อค้า', gentry: 'ผู้ดี', noble: 'ขุนนาง', royal: 'ราชวงศ์',
  male: 'ชาย', female: 'หญิง', androgynous: 'ไม่ระบุเพศชัดเจน', Male: 'ชาย', Female: 'หญิง', Androgynous: 'ไม่ระบุเพศชัดเจน',
  monarchy: 'ราชาธิปไตย', empire: 'จักรวรรดิ', republic: 'สาธารณรัฐ', theocracy: 'เทวาธิปไตย', oligarchy: 'คณาธิปไตย', tribal: 'ชนเผ่า', magocracy: 'ระบอบจอมเวท', citystate: 'นครรัฐ',

  // ---- common words
  Language: 'ภาษา', Load: 'โหลด', Rename: 'เปลี่ยนชื่อ', Delete: 'ลบ', Continue: 'ต่อไป', Outcome: 'ผลลัพธ์', Menu: 'เมนู', Open: 'เปิด', None: 'ไม่มี', Random: 'สุ่ม',
  Click: 'คลิก', Event: 'เหตุการณ์', Coin: 'เหรียญ', y: 'ปี', active: 'ใช้งานอยู่',

  // ---- header / time controls / sidebar
  Advance: 'เดินเวลา', 'Advance time': 'เดินเวลา', 'Resolve the pending decision first': 'ต้องตัดสินใจเรื่องที่ค้างอยู่ก่อน',
  'Advance {n} year': 'เดินเวลา {n} ปี', 'Advance {n} years': 'เดินเวลา {n} ปี',
  'Age {n}': 'อายุ {n}', 'Save game': 'บันทึกเกม', 'Return to title': 'กลับหน้าชื่อเกม', 'Etheria home': 'หน้าหลักเอเทเรีย', 'Main navigation': 'เมนูหลัก',
  'Gen {gen} · {dynasty} · seed {seed}': 'รุ่นที่ {gen} · {dynasty} · ซีด {seed}',

  // ---- event modal
  'Very likely': 'น่าจะสำเร็จมาก', Likely: 'มีโอกาสสำเร็จ', Uncertain: 'ไม่แน่นอน', Risky: 'เสี่ยง', 'Long odds': 'โอกาสริบหรี่',
  'Look around first': 'ขอดูรอบๆ ก่อน', 'A decision awaits:': 'มีเรื่องรอให้ตัดสินใจ:', 'Time is paused until you choose.': 'เวลาจะหยุดไว้จนกว่าคุณจะเลือก',

  // ---- death / succession
  'A life ends': 'ชีวิตหนึ่งจบลง', 'A life has ended': 'ชีวิตหนึ่งได้จบลงแล้ว', 'aged {n}': 'อายุ {n} ปี', 'died of {cause}': 'เสียชีวิตจาก {cause}',
  Life: 'ชีวิต', 'Peak:': 'จุดสูงสุด:', 'Last occupation:': 'อาชีพสุดท้าย:', 'Kingdom:': 'อาณาจักร:', 'Fame:': 'ชื่อเสียง:', 'Wealth:': 'ทรัพย์สิน:', 'Spouse:': 'คู่สมรส:',
  Descendants: 'ทายาท', 'No children.': 'ไม่มีบุตร', Feats: 'วีรกรรม', 'Mark on History': 'รอยจารึกในประวัติศาสตร์', 'The story continues…': 'เรื่องราวยังดำเนินต่อไป…',
  'No living kin remain to carry your name.': 'ไม่มีญาติที่ยังมีชีวิตอยู่เพื่อสืบทอดนามสกุลของคุณ',
  'Begin a new bloodline in this world': 'เริ่มสายเลือดใหม่ในโลกใบนี้', 'age {n}': 'อายุ {n}', ' · mage': ' · จอมเวท', ' · RULER': ' · ผู้ปกครอง',
  'The world does not reset: kingdoms, wars and history continue exactly as they were. Heirs inherit wealth, property, heirlooms, and a share of your reputation.':
    'โลกจะไม่รีเซ็ต อาณาจักร สงคราม และประวัติศาสตร์ดำเนินต่อไปตามเดิม ทายาทจะสืบทอดทรัพย์สิน ที่ดิน ของมรดก และชื่อเสียงส่วนหนึ่งของคุณ',

  // ---- toasts / save status
  'Game saved.': 'บันทึกเกมแล้ว', 'Saved to a new slot.': 'บันทึกลงช่องใหม่แล้ว', 'Save deleted.': 'ลบเซฟแล้ว', 'Save imported.': 'นำเข้าเซฟแล้ว',
  'Loaded {name}': 'โหลด {name} แล้ว', 'Save failed: {msg}': 'บันทึกไม่สำเร็จ: {msg}', 'Something went wrong: {msg}': 'เกิดข้อผิดพลาด: {msg}',
  'Autosaved {time}': 'บันทึกอัตโนมัติเมื่อ {time}', 'Autosave failed: {msg}': 'บันทึกอัตโนมัติไม่สำเร็จ: {msg}', 'Saved {time}': 'บันทึกเมื่อ {time}',

  // ---- settings page
  'Settings & Saves': 'ตั้งค่าและเซฟ',
  'Autosave keeps your life safe in this browser (IndexedDB). Export files to back up or move to another device.':
    'ระบบบันทึกอัตโนมัติจะเก็บชีวิตของคุณไว้ในเบราว์เซอร์นี้ (IndexedDB) ส่งออกเป็นไฟล์เพื่อสำรองข้อมูลหรือย้ายไปอุปกรณ์อื่น',
  Saves: 'เซฟ', Audio: 'เสียง', Display: 'การแสดงผล', 'How to Play': 'วิธีเล่น',
  'Current Game': 'เกมปัจจุบัน', 'Seed {seed} · save v{version} · year {year}': 'ซีด {seed} · เซฟ v{version} · ปี {year}',
  'Not yet saved this session.': 'ยังไม่ได้บันทึกในรอบนี้', 'Automatic saving': 'บันทึกอัตโนมัติ', 'Save now': 'บันทึกตอนนี้', 'Save to a new slot': 'บันทึกลงช่องใหม่',
  'Export to file': 'ส่งออกเป็นไฟล์', 'Import from file': 'นำเข้าจากไฟล์', 'Save Slots': 'ช่องเซฟ', 'No saves yet.': 'ยังไม่มีเซฟ',
  '{character} · YD {year} · gen {gen} · seed {seed}': '{character} · YD {year} · รุ่นที่ {gen} · ซีด {seed}',
  'Rename save': 'เปลี่ยนชื่อเซฟ', 'Delete "{name}" permanently?': 'ลบ "{name}" ถาวรหรือไม่?',
  Atmosphere: 'บรรยากาศ',
  'Audio is synthesized in your browser and never plays until you enable it. Interface sounds only play in response to your actions.':
    'เสียงทั้งหมดสังเคราะห์ขึ้นในเบราว์เซอร์ และจะไม่เล่นจนกว่าคุณจะเปิดใช้ เสียงของเมนูจะดังเฉพาะเมื่อคุณกดทำอะไรบางอย่าง',
  'Master volume': 'ระดับเสียงหลัก', 'Music & ambience': 'ดนตรีและเสียงบรรยากาศ', 'Interface & magic effects': 'เสียงเมนูและเอฟเฟกต์เวทมนตร์',
  'Mute everything': 'ปิดเสียงทั้งหมด', 'Fantasy ambient music': 'ดนตรีแฟนตาซีเบาๆ', Ambience: 'บรรยากาศแวดล้อม',
  'Medieval town murmur': 'เสียงจอแจในเมืองยุคกลาง', 'Open wind': 'เสียงลมโล่งกว้าง',
  'Display & Accessibility': 'การแสดงผลและการเข้าถึง', 'Text size': 'ขนาดตัวอักษร', 'Reduce motion (disables animations)': 'ลดการเคลื่อนไหว (ปิดแอนิเมชัน)',
  'Choose the language of the game interface. Story events and world data are still being translated and may stay in English.':
    'เลือกภาษาของหน้าจอเกม ส่วนเนื้อเรื่องเหตุการณ์และข้อมูลโลกกำลังทยอยแปล บางส่วนอาจยังเป็นภาษาอังกฤษ',

  ' with +1, +2, +5 or +10 years. The simulation stops by itself when a decision needs you or your character dies.':
    ' ครั้งละ +1, +2, +5 หรือ +10 ปี การจำลองจะหยุดเองเมื่อมีเรื่องที่ต้องให้คุณตัดสินใจ หรือเมื่อตัวละครของคุณเสียชีวิต',
  'Choose your yearly focus': 'เลือกจุดมุ่งหมายประจำปี',
  ' on the Overview (study, train, magic, work, socialize, adventure, rest). It steers growth and which events find you.':
    ' ในหน้าภาพรวม (เรียน ฝึก เวทมนตร์ ทำงาน เข้าสังคม ผจญภัย พักผ่อน) สิ่งนี้กำหนดการเติบโตและเหตุการณ์ที่จะเข้ามาหาคุณ',
  'Spend your 3 yearly actions': 'ใช้การกระทำ 3 ครั้งต่อปี',
  ' on relationships, training, crafting, quests, spells or trade. They refresh each year.':
    ' กับความสัมพันธ์ การฝึก การประดิษฐ์ ภารกิจ คาถา หรือการค้า การกระทำจะรีเซ็ตทุกปี',
  'Shape the world:': 'หล่อหลอมโลก:',
  ' diplomats broker peace, generals sway wars, heroes and founders change history. The world keeps evolving without you.':
    ' ทูตเจรจาสันติภาพ แม่ทัพชี้ชะตาสงคราม วีรบุรุษและผู้ก่อตั้งเปลี่ยนประวัติศาสตร์ โลกยังคงเปลี่ยนแปลงต่อไปแม้ไม่มีคุณ',
  'Generations:': 'การสืบสกุล:',
  ' when a life ends, pick an heir to continue — wealth, property, heirlooms, bloodline and reputation pass on. The world never resets.':
    ' เมื่อชีวิตหนึ่งจบลง เลือกทายาทมาเล่นต่อ ทรัพย์สิน ที่ดิน ของมรดก สายเลือด และชื่อเสียงจะส่งต่อไป โลกไม่เคยรีเซ็ต',
  'Saves:': 'การบันทึก:', ' autosave is on by default. Use Export to keep a backup file.': ' ระบบบันทึกอัตโนมัติเปิดไว้ตั้งแต่ต้น ใช้ "ส่งออก" เพื่อเก็บไฟล์สำรอง',

  // ---- title screen
  'A generational life simulator': 'เกมจำลองชีวิตข้ามรุ่น', 'THE LIVING FANTASY WORLD': 'โลกแฟนตาซีที่มีชีวิต',
  'Be born. Grow. Love, lead, quest and fall. Every life is a story, every decision changes the future, every generation leaves a legacy — and the world keeps turning without you.':
    'ถือกำเนิด เติบโต รัก เป็นผู้นำ ออกผจญภัย และล้มลง ทุกชีวิตคือเรื่องราว ทุกการตัดสินใจเปลี่ยนอนาคต ทุกรุ่นทิ้งมรดกไว้ และโลกยังหมุนต่อไปแม้ไม่มีคุณ',
  'Begin a New Life': 'เริ่มชีวิตใหม่', 'Import a save file': 'นำเข้าไฟล์เซฟ', 'Atmospheric music (optional)': 'ดนตรีบรรยากาศ (ไม่บังคับ)',
  'Saved Lives': 'ชีวิตที่บันทึกไว้', 'No saved lives yet. Your progress is saved automatically in this browser.': 'ยังไม่มีชีวิตที่บันทึกไว้ ความคืบหน้าจะถูกบันทึกอัตโนมัติในเบราว์เซอร์นี้',
  'Delete save': 'ลบเซฟ', 'Delete "{name}"?': 'ลบ "{name}" หรือไม่?', '{character} · {race} · YD {year} · gen {gen} · {date}': '{character} · {race} · YD {year} · รุ่นที่ {gen} · {date}',

  // ---- character creator
  '← Back': '← กลับ', 'Be Born in Etheria': 'ถือกำเนิดในเอเทเรีย', "Fate's Preferences": 'ความต้องการจากโชคชะตา',
  Race: 'เผ่าพันธุ์', 'Random (by birthplace)': 'สุ่ม (ตามถิ่นกำเนิด)', 'Family station': 'ฐานะครอบครัว', 'Gender presentation': 'เพศสภาพ',
  'First name (optional)': 'ชื่อ (ไม่บังคับ)', 'Leave blank for a fitting name': 'เว้นว่างไว้ให้ระบบตั้งชื่อที่เหมาะสม',
  'World seed (optional)': 'ซีดของโลก (ไม่บังคับ)', 'Any text or number': 'ข้อความหรือตัวเลขอะไรก็ได้', Reroll: 'สุ่มใหม่', 'Use seed': 'ใช้ซีด',
  'Each roll generates an entire world with its own kingdoms and history, and a believable family. The seed is preserved in your save.':
    'การสุ่มแต่ละครั้งสร้างโลกทั้งใบ พร้อมอาณาจักร ประวัติศาสตร์ และครอบครัวที่สมจริง ซีดจะถูกเก็บไว้ในเซฟของคุณ',
  'The Child': 'เด็กน้อย', 'seed {seed}': 'ซีด {seed}', '{x} blood': 'สายเลือด{x}', 'born {place}': 'เกิดที่ {place}',
  '{cls} family': 'ครอบครัว{cls}', 'Bloodline: {x}': 'สายเลือด: {x}', 'Rare gift': 'พรสวรรค์หายาก',
  Father: 'บิดา', Mother: 'มารดา', Siblings: 'พี่น้อง', 'none yet': 'ยังไม่มี', 'Family wealth': 'ทรัพย์สินครอบครัว', Affinity: 'ความเข้ากับเวท',
  'A rare ability slumbers within.': 'พลังหายากหลับใหลอยู่ภายใน',
  'No magical affinity — a mundane life, but not a lesser one.': 'ไม่มีพรสวรรค์ด้านเวท — ชีวิตธรรมดา แต่ไม่ได้ด้อยกว่าใคร',
  Talents: 'พรสวรรค์', 'Begin this life': 'เริ่มชีวิตนี้', 'Weaving the threads of fate…': 'กำลังถักทอเส้นด้ายแห่งโชคชะตา…',
};

Object.assign(TH, TH_DATA, TH_PAGES);
