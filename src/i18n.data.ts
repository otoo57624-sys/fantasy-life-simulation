// Thai names for game data: races, careers, education, items, schools of magic, institutions, faiths, regions, monsters, civilizations and common enums.
// Key = the English `name` used in src/data/*.ts. Proper nouns without a natural Thai form are transliterated.
export const TH_DATA: Record<string, string> = {
  // races
  Human: 'มนุษย์', 'High Elf': 'เอลฟ์สูงศักดิ์', 'Wood Elf': 'เอลฟ์ป่า', 'Dark Elf': 'เอลฟ์ราตรี', Dwarf: 'คนแคระ', Beastfolk: 'เผ่าอสูรสัตว์', Dragonkin: 'เผ่ามังกร', Demon: 'ปีศาจ', Celestial: 'เผ่าสวรรค์', Halfling: 'ฮาล์ฟลิง', Orc: 'ออร์ค', 'Ancient Bloodline': 'สายเลือดโบราณ',
  // careers & education
  'No Occupation': 'ไม่มีอาชีพ', Farmer: 'ชาวนา', Merchant: 'พ่อค้า', Blacksmith: 'ช่างตีเหล็ก', Carpenter: 'ช่างไม้', Alchemist: 'นักเล่นแร่แปรธาตุ', Healer: 'หมอรักษา', Scholar: 'นักปราชญ์', Mage: 'จอมเวท', Soldier: 'ทหาร', Knight: 'อัศวิน', 'Royal Guard': 'ราชองครักษ์',
  Adventurer: 'นักผจญภัย', 'Guild Member': 'สมาชิกกิลด์', 'Guild Master': 'หัวหน้ากิลด์', Noble: 'ขุนนาง', Diplomat: 'นักการทูต', General: 'แม่ทัพ', Priest: 'นักบวช', 'Royal Advisor': 'ที่ปรึกษาราชสำนัก', King: 'กษัตริย์', Queen: 'ราชินี', Emperor: 'จักรพรรดิ', Explorer: 'นักสำรวจ', Assassin: 'นักฆ่า', 'Legendary Hero': 'วีรบุรุษในตำนาน',
  'No Formal Schooling': 'ไม่ได้เรียนในระบบ', 'Village Education': 'การศึกษาในหมู่บ้าน', 'Royal Academy': 'ราชวิทยาลัย', 'Magic Academy': 'สถาบันเวทมนตร์', 'Military Academy': 'โรงเรียนนายร้อย', 'Religious Education': 'การศึกษาทางศาสนา', 'Private Tutoring': 'ครูสอนพิเศษส่วนตัว', 'Guild Apprenticeship': 'ฝึกงานกับกิลด์', 'Independent Learning': 'เรียนรู้ด้วยตนเอง',
  // items
  'Iron Dagger': 'มีดสั้นเหล็ก', 'Steel Shortsword': 'ดาบสั้นเหล็กกล้า', "Knight's Longsword": 'ดาบยาวของอัศวิน', 'Dwarven Warhammer': 'ค้อนศึกคนแคระ', 'Hunting Bow': 'ธนูล่าสัตว์', 'Oakheart Staff': 'คทาแก่นโอ๊ก', 'Moonblade of the Vael': 'ดาบจันทราแห่งเวล', 'Leather Jerkin': 'เสื้อหนัง', 'Chainmail Hauberk': 'เสื้อเกราะโซ่', 'Knightly Plate Armor': 'เกราะเหล็กอัศวิน', 'Dragonscale Mantle': 'ผ้าคลุมเกล็ดมังกร',
  "Commoner's Clothes": 'เสื้อผ้าสามัญชน', "Merchant's Coat": 'เสื้อคลุมพ่อค้า', 'Noble Finery': 'อาภรณ์ขุนนาง', "Scholar's Robes": 'ชุดคลุมนักปราชญ์', "Archmage's Vestments": 'อาภรณ์จอมเวทชั้นสูง', 'Healing Draught': 'น้ำยาสมานแผล', 'Greater Healing Elixir': 'ยาอายุวัฒนะชั้นสูง', 'Mana Tonic': 'ยาบำรุงมานา', 'Draught of Insight': 'น้ำยาแห่งปัญญา', 'Elixir of Fortune': 'ยาแห่งโชคลาภ',
  'Iron Ore': 'แร่เหล็ก', 'Bundle of Moonpetal Herbs': 'มัดสมุนไพรกลีบจันทร์', 'Seasoned Timber': 'ไม้แปรรูป', 'Mana Crystal': 'ผลึกมานา', 'Dragon Scale': 'เกล็ดมังกร', 'Village Primer': 'แบบเรียนหมู่บ้าน', 'Treatise on Elementary Arcana': 'ตำราเวทมนตร์เบื้องต้น', "Marshal Valdrin's Tactics": 'ยุทธวิธีของจอมพลวัลดริน', "The Healer's Compendium": 'คัมภีร์หมอรักษา', "The Merchant's Ledger": 'สมุดบัญชีพ่อค้า', 'The Whisper Codex': 'คัมภีร์กระซิบ',
  'Amulet of the Dawn': 'เครื่องรางแห่งรุ่งอรุณ', 'Orb of Distant Seeing': 'ลูกแก้วมองไกล', 'Starforged Signet': 'แหวนตราหลอมจากดวงดาว', 'Crown of Ash': 'มงกุฎเถ้าถ่าน', 'Aurel Sky-Coin': 'เหรียญฟ้าแห่งออเรล', 'Fossilized Dragon Egg': 'ไข่มังกรกลายเป็นหิน', "Sunken King's Idol": 'เทวรูปของราชาจมใต้น้ำ', 'Rune Tablet of the Deepkings': 'แผ่นจารึกรูนของราชาใต้ดิน', 'Seal of Passage': 'ตราผ่านทาง', 'Sealed Letter': 'จดหมายผนึก',
  'Forge a Dagger': 'ตีมีดสั้น', 'Forge a Shortsword': 'ตีดาบสั้น', 'Forge a Warhammer': 'ตีค้อนศึก', 'Carve a Hunting Bow': 'แกะสลักธนูล่าสัตว์', 'Craft a Focusing Staff': 'ประดิษฐ์คทารวมสมาธิ', 'Brew Healing Draught': 'ต้มน้ำยาสมานแผล', 'Brew Mana Tonic': 'ต้มยาบำรุงมานา', 'Distill Greater Healing': 'กลั่นยารักษาชั้นสูง',
  'Family Home': 'บ้านของครอบครัว', 'Rented Room': 'ห้องเช่า', 'Rented House': 'บ้านเช่า', 'Owned Property': 'บ้านของตัวเอง', Frugal: 'ประหยัด', Modest: 'เรียบง่าย', Comfortable: 'สุขสบาย', Lavish: 'หรูหรา', Cottage: 'กระท่อม', Townhouse: 'ทาวน์เฮาส์',
  // schools of magic & abilities
  Fire: 'ไฟ', Water: 'น้ำ', Wind: 'ลม', Earth: 'ดิน', Lightning: 'สายฟ้า', Ice: 'น้ำแข็ง', Light: 'แสง', Darkness: 'ความมืด', Nature: 'ธรรมชาติ', Blood: 'โลหิต', Spirit: 'วิญญาณ', Time: 'กาลเวลา', Space: 'มิติ', Void: 'ความว่างเปล่า', 'Ancient Magic': 'เวทโบราณ',
  'Mana Wellspring': 'บ่อน้ำพุมานา', Spellweaver: 'ผู้ถักทอคาถา', Truesight: 'ตาแห่งความจริง', 'Deathless Mind': 'จิตอมตะ', Chronosense: 'สัมผัสกาลเวลา', 'Dragon Voice': 'เสียงมังกร', 'Echo of the Ancients': 'เสียงสะท้อนแห่งชนโบราณ', Starborn: 'ผู้กำเนิดจากดวงดาว',
  'Spire of Aurelith': 'หอคอยแห่งออเรลิธ', 'Emberhall Conservatory': 'หอศิลป์เอมเบอร์ฮอลล์', 'The Verdant Circle': 'วงล้อมสีเขียว', 'Umbral Cloister': 'อารามเงามืด',
  // regions, faiths, civilizations
  Aurelheim: 'ออเรลไฮม์', Valdrath: 'วัลดราธ', Soluneth: 'โซลูเนธ', Verdane: 'เวอร์เดน', 'The Shattered Isles': 'หมู่เกาะแตกร้าว', Aurelian: 'ชาวออเรล', Valdrathi: 'ชาววัลดราธ', Solunar: 'ชาวโซลูนาร์', Verdanic: 'ชาวเวอร์เดน', Isleborn: 'ชาวเกาะ',
  'The Radiant Concord': 'สนธิสัญญาแห่งรัศมี', 'Order of the Deep Root': 'ภราดรภาพรากลึก', 'The Ashen Court': 'ราชสำนักเถ้าถ่าน', 'Cult of the Tide-Mother': 'ลัทธิมารดาแห่งกระแสน้ำ', 'Starforged Covenant': 'พันธสัญญาแห่งดวงดาว', 'Way of the Hollow Moon': 'วิถีแห่งจันทร์กลวง', 'The Wyrm-Choir': 'คณะขับร้องแห่งไวร์ม', 'The Ancestral Moot': 'สภาบรรพบุรุษ',
  Solenne: 'โซเลนเน', Morvath: 'มอร์วาธ', Nerith: 'เนริธ', Durgan: 'เดอร์แกน', Ysmere: 'อิสเมียร์', Vyrmath: 'เวอร์มาธ', Xhal: 'ซาล', Aeon: 'อีออน', Kharos: 'คารอส',
  'The Aurel Empire': 'จักรวรรดิออเรล', 'The Sunken Kings of Khemri': 'ราชาจมใต้น้ำแห่งเคมรี', "The Vael'thar Concord": 'สนธิสัญญาเวลธาร์', 'The Drukhar Deepkings': 'ราชาใต้ดินแห่งดรูคาร์', 'The Silent Hours': 'ชั่วโมงเงียบงัน', 'The Sundered Crown': 'มงกุฎที่แตกสลาย', 'The Thirteenth Hour': 'ชั่วโมงที่สิบสาม', 'The Hollow Tide': 'กระแสน้ำกลวง',
  // monsters
  Emberwyrm: 'ไวร์มถ่านไฟ', Frostwyrm: 'ไวร์มน้ำแข็ง', 'Cliff Wyvern': 'ไวเวิร์นหน้าผา', 'Mudfang Goblins': 'ก๊อบลินเขี้ยวโคลน', 'Outcast Warband': 'กองโจรผู้ถูกขับไล่', 'Bridge Troll': 'โทรลล์ใต้สะพาน', 'Cinder Elemental': 'ธาตุเถ้าถ่าน', 'Tidal Elemental': 'ธาตุกระแสน้ำ', 'Moonlit Wisp': 'วิสป์แสงจันทร์', 'Wailing Banshee': 'แบนชีร่ำไห้', 'Hollow Imp': 'อิมป์กลวง', 'Pit Lord': 'เจ้าแห่งขุมนรก',
  'Barrow Wight': 'ไวท์แห่งสุสาน', 'Skeleton Legion': 'กองทัพโครงกระดูก', 'Lich of the Red Hours': 'ลิชแห่งยามโลหิต', 'Aurel Sentinel': 'ผู้พิทักษ์ออเรล', 'Sunken Warden': 'ผู้เฝ้ายามใต้น้ำ', 'Storm Gryphon': 'กริฟฟอนพายุ', Basilisk: 'บาซิลิสก์', 'Marsh Hydra': 'ไฮดราหนองน้ำ', 'Dawn Kirin': 'กิรินรุ่งอรุณ',
  // enums
  Ocean: 'มหาสมุทร', Plains: 'ทุ่งราบ', Forest: 'ป่า', Mountains: 'ภูเขา', Desert: 'ทะเลทราย', Tundra: 'ทุนดรา', Swamp: 'หนองน้ำ',
  ruin: 'ซากปรักหักพัง', forest: 'ป่า', mountain: 'ภูเขา', desert: 'ทะเลทราย', island: 'เกาะ', underground: 'ใต้ดิน', danger: 'พื้นที่อันตราย',
  village: 'หมู่บ้าน', town: 'เมือง', city: 'นคร', capital: 'เมืองหลวง', fortress: 'ป้อมปราการ', port: 'เมืองท่า',
  famine: 'ทุพภิกขภัย', plague: 'โรคระบาด', rebellion: 'กบฏ', disaster: 'ภัยพิบัติ', succession: 'ศึกสืบบัลลังก์', prosperity: 'ความรุ่งเรือง', war: 'สงคราม',
  kingdom: 'ราชอาณาจักร', empire: 'จักรวรรดิ',
  father: 'บิดา', mother: 'มารดา', sibling: 'พี่น้อง', friend: 'เพื่อน', rival: 'คู่แข่ง', mentor: 'ผู้ชี้แนะ', teacher: 'ครู', spouse: 'คู่สมรส', child: 'บุตร', relative: 'ญาติ', ally: 'พันธมิตร', lover: 'คนรัก', student: 'ศิษย์', companion: 'เพื่อนร่วมทาง',
  weapon: 'อาวุธ', armor: 'เกราะ', clothing: 'เครื่องแต่งกาย', potion: 'ยา', material: 'วัตถุดิบ', book: 'หนังสือ', artifact: 'วัตถุเวท', collectible: 'ของสะสม', quest: 'ภารกิจ',
  common: 'ธรรมดา', uncommon: 'ไม่ธรรมดา', rare: 'หายาก', legendary: 'ในตำนาน',
  hunt: 'ล่า', relic: 'โบราณวัตถุ', explore: 'สำรวจ', escort: 'คุ้มกัน', scholar: 'ค้นคว้า',
  careful: 'ระมัดระวัง', balanced: 'สมดุล', bold: 'บุกบั่น',
  shop: 'ร้านค้า', house: 'บ้าน', manor: 'คฤหาสน์', estate: 'ที่ดินผืนใหญ่', cottage: 'กระท่อม',
  life: 'ชีวิต', family: 'ครอบครัว', career: 'อาชีพ', magic: 'เวทมนตร์', adventure: 'การผจญภัย', world: 'โลก', money: 'การเงิน', health: 'สุขภาพ', social: 'สังคม', edu: 'การศึกษา', legacy: 'มรดก',
  monarchy: 'ราชาธิปไตย', republic: 'สาธารณรัฐ',
};
