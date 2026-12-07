import { useEffect, useRef } from 'react';
import { RACE_DEFS } from '../data/races';
import type { Person } from '../engine/types';
import { ageEq } from '../engine/util';

function shade(hex: string, amt: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const cl = (v: number) => Math.max(0, Math.min(255, v));
  const r = cl((n >> 16) + amt), g = cl(((n >> 8) & 255) + amt), b = cl((n & 255) + amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
function blend(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, '0')}`;
}
const CLASS_COLOR: Record<string, [string, string]> = {
  outcast: ['#5a4a3a', '#3e3226'], peasant: ['#7a6a4a', '#554a32'], commoner: ['#3f6a8a', '#2b4a62'], artisan: ['#7a4a2a', '#53321c'],
  merchant: ['#2f6b4a', '#1f4a32'], gentry: ['#5a3a8a', '#3d2860'], noble: ['#8a2a4a', '#601c34'], royal: ['#a01c2c', '#6e121e'],
};

export function drawPortrait(ctx: CanvasRenderingContext2D, p: Person, year: number, bg: string) {
  const rd = RACE_DEFS[p.race];
  const eq = ageEq(p, year);
  const child = eq < 12, old = eq >= 62, mid = eq >= 45;
  const skin = rd.skin[p.look.skin % rd.skin.length];
  let hair = rd.hair[p.look.hair % rd.hair.length];
  const eyeC = rd.eyes[p.look.eyes % rd.eyes.length];
  if (old) hair = blend(hair, '#d8d8d8', 0.85); else if (mid) hair = blend(hair, '#b8b8b8', 0.35);
  const P = (x: number, y: number, c: string, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  ctx.clearRect(0, 0, 32, 32);
  // background: banded sky + hills
  const bands = [shade(bg, 55), shade(bg, 38), shade(bg, 22), shade(bg, 8), bg, shade(bg, -14)];
  bands.forEach((c, i) => P(0, i * 3, c, 32, 3));
  for (let i = 0; i < 9; i++) P((i * 11 + p.id * 7) % 32, (i * 5 + p.id) % 9, '#ffffff', 1, 1);
  for (let x = 0; x < 32; x++) { const h = 20 + Math.round(2 * Math.sin(x / 3 + p.id)); P(x, h, shade(bg, -45), 1, 12); }
  const cx = 16, cy = child ? 17 : 15, rx = child ? 6 : 7, ry = child ? 6.5 : 8;
  // wings / halo behind
  if (p.race === 'celestial') { for (let i = 0; i < 6; i++) { P(3 - i * 0.4 + 0, 12 + i * 2, '#f8f4ea', 6 - i, 2); P(23 + i * 0.4, 12 + i * 2, '#f8f4ea', 6 - i, 2); } }
  // body
  const [c1, c2] = CLASS_COLOR[p.cls] ?? CLASS_COLOR.commoner;
  const top = child ? 25 : 24;
  for (let y = top; y < 32; y++) { const inset = Math.max(0, 3 - (y - top)); P(5 + inset, y, c1, 22 - inset * 2, 1); }
  P(5, top + 3, c2, 22, 5);
  P(14, top - 3, shade(skin, -22), 4, 4); // neck
  P(13, top, shade(skin, -12), 6, 1);
  if (p.cls === 'noble' || p.cls === 'royal') { P(10, top, '#e8c872', 12, 1); P(15, top, '#e8c872', 2, 7); }
  if (['knight', 'soldier', 'royalGuard', 'general', 'hero'].includes(p.careerId)) { P(4, top, '#b8c0cc', 6, 3); P(22, top, '#b8c0cc', 6, 3); P(4, top + 3, '#7a8290', 6, 1); P(22, top + 3, '#7a8290', 6, 1); }
  if (p.careerId === 'priest') { P(13, top, '#f4f0e0', 6, 4); P(15, top + 4, '#e8c872', 2, 3); }
  if (p.careerId === 'healer') P(15, top + 2, '#e04a4a', 2, 3);
  if (p.careerId === 'merchant') P(11, top + 2, '#e8c872', 2, 2);
  // behind-head hair (long)
  const longHair = p.look.style === 1 || p.look.style === 4;
  if (longHair && !(old && p.look.style === 4)) for (let y = cy - 3; y < cy + 10; y++) { P(cx - rx - 1, y, hair, 2, 1); P(cx + rx, y, hair, 2, 1); }
  // ears
  const elfish = ['highElf', 'woodElf', 'darkElf', 'celestial'].includes(p.race);
  if (elfish) { P(cx - rx - 2, cy - 2, skin, 2, 1); P(cx - rx - 3, cy - 3, skin, 1, 1); P(cx + rx + 1, cy - 2, skin, 2, 1); P(cx + rx + 2, cy - 3, skin, 1, 1); }
  else { P(cx - rx - 1, cy, skin, 1, 3); P(cx + rx, cy, skin, 1, 3); }
  // head
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1) P(x, y, x > cx + rx * 0.45 ? shade(skin, -16) : y > cy + ry * 0.6 ? shade(skin, -8) : skin);
  }
  // hair cap
  const style = p.look.style;
  const bald = style === 5 || (old && p.look.style % 2 === 0 && p.gender === 'male');
  if (!bald && p.race !== 'dragonkin' || (p.race === 'dragonkin' && style < 4)) {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = (x + 0.5 - cx) / (rx + 1), dy = (y + 0.5 - (cy - 1)) / (ry + 1.5);
      if (dx * dx + dy * dy <= 1 && y <= cy - ry * 0.28 - (style === 2 ? 0 : 0)) P(x, y, hair);
    }
    if (style === 0 || style === 3) { P(cx - rx, cy - 2, hair, 1, 3); P(cx + rx - 1, cy - 2, hair, 1, 3); }
    if (style === 2) for (let i = 0; i < 5; i++) P(cx - 5 + i * 2.5, cy - ry - 2 - (i % 2), hair, 2, 2);
    if (style === 3) { P(cx + 4, cy - ry - 2, hair, 4, 4); P(cx + 5, cy - ry - 1, shade(hair, 25), 2, 2); }
    if (style === 4) for (let y = cy + 2; y < cy + 12; y++) P(cx + rx + 1 + ((y % 2)), y, hair, 2, 1);
    for (let x = cx - rx + 1; x < cx + rx - 1; x += 2) P(x, Math.round(cy - ry * 0.3), hair, 1, 1);
  }
  if (p.race === 'halfling') for (let x = cx - rx; x <= cx + rx; x += 2) { P(x, cy - ry - 1, hair, 2, 2); }
  // beard
  if ((p.race === 'dwarf' && !child) || (p.gender === 'male' && eq > 20 && p.look.style % 3 === 1 && p.race !== 'celestial' && p.race !== 'highElf')) {
    const bh = p.race === 'dwarf' ? 7 : 3;
    for (let y = cy + 3; y < cy + 3 + bh; y++) { const w = Math.max(3, rx * 2 - (y - cy - 3) * (p.race === 'dwarf' ? 1 : 2)); P(cx - w / 2, y, hair, w, 1); }
    if (p.race === 'dwarf') { P(cx - 4, cy + 5 + 2, shade(hair, 30), 1, 1); P(cx + 3, cy + 7, shade(hair, 30), 1, 1); }
  }
  // face
  const ey = cy + (child ? 0 : -1);
  P(cx - 4, ey - 2, shade(hair, -30), 3, 1); P(cx + 1, ey - 2, shade(hair, -30), 3, 1);
  if (p.race === 'orc') { P(cx - 4, ey - 2, '#2a2a2a', 3, 1); P(cx + 1, ey - 2, '#2a2a2a', 3, 1); }
  P(cx - 4, ey, '#ffffff', 2, 1); P(cx - 3, ey, eyeC, 1, child ? 2 : 1); P(cx + 2, ey, '#ffffff', 2, 1); P(cx + 2, ey, eyeC, 1, child ? 2 : 1);
  if (p.race === 'ancient') { P(cx - 4, ey, '#aef', 2, 1); P(cx + 2, ey, '#aef', 2, 1); P(cx - 1, cy - ry + 2, '#8ef', 2, 1); P(cx, cy - ry + 3, '#8ef', 1, 2); }
  if (p.race === 'demon') P(cx - 3, ey, '#ffdd33', 1, 1), P(cx + 2, ey, '#ffdd33', 1, 1);
  P(cx, cy + 2, shade(skin, -28), 1, 2);
  const mood = 'happy';
  void mood;
  P(cx - 2, cy + 5, '#7a2a2a', 4, 1);
  if (!old && !child) { P(cx - 3, cy + 4, '#7a2a2a', 1, 1); P(cx + 2, cy + 4, '#7a2a2a', 1, 1); }
  if (old) { P(cx - 5, ey + 1, shade(skin, -35), 2, 1); P(cx + 4, ey + 1, shade(skin, -35), 2, 1); P(cx - 2, cy - ry + 3, shade(skin, -30), 4, 1); }
  // race features
  if (p.race === 'orc') { P(cx - 3, cy + 4, '#f4f0dc', 1, 2); P(cx + 2, cy + 4, '#f4f0dc', 1, 2); }
  if (p.race === 'beastfolk') { P(cx - 7, cy - ry - 3, hair, 3, 4); P(cx + 4, cy - ry - 3, hair, 3, 4); P(cx - 6, cy - ry - 2, '#e0a0a0', 1, 2); P(cx + 5, cy - ry - 2, '#e0a0a0', 1, 2); P(cx - 1, cy + 3, '#2a2a2a', 2, 1); for (const s of [-1, 1]) { P(cx + s * 5, cy + 3, '#ffffff66', 3, 1); P(cx + s * 5, cy + 4, '#ffffff66', 3, 1); } }
  if (p.race === 'dragonkin') { for (let i = 0; i < 5; i++) P(cx - rx + 1 + (i % 2), cy + 1 + i, shade(skin, 35), 1, 1), P(cx + rx - 2 - (i % 2), cy + 1 + i, shade(skin, 35), 1, 1); P(cx - 6, cy - ry, '#e8dcc0', 1, 3); P(cx - 7, cy - ry - 2, '#e8dcc0', 1, 2); P(cx + 5, cy - ry, '#e8dcc0', 1, 3); P(cx + 6, cy - ry - 2, '#e8dcc0', 1, 2); }
  if (p.race === 'demon') { P(cx - 6, cy - ry, '#2a1a1a', 2, 2); P(cx - 7, cy - ry - 2, '#2a1a1a', 2, 3); P(cx - 8, cy - ry - 4, '#2a1a1a', 1, 3); P(cx + 4, cy - ry, '#2a1a1a', 2, 2); P(cx + 5, cy - ry - 2, '#2a1a1a', 2, 3); P(cx + 7, cy - ry - 4, '#2a1a1a', 1, 3); }
  if (p.race === 'celestial') { P(cx - 5, 2, '#fff0a0', 10, 1); P(cx - 6, 3, '#f0cf60', 1, 1); P(cx + 5, 3, '#f0cf60', 1, 1); P(cx - 5, 4, '#fff0a0', 10, 1); }
  if (p.race === 'highElf') P(cx - 4, cy - ry + 2, '#e8c872', 8, 1), P(cx, cy - ry + 3, '#6ac0f0', 1, 1);
  if (p.race === 'woodElf') { P(cx + 3, cy - ry, '#58b048', 2, 1); P(cx + 4, cy - ry - 1, '#3f8a38', 2, 1); P(cx - 5, cy - 1, '#58b04899', 1, 2); }
  if (p.race === 'darkElf') { P(cx - 5, cy + 1, '#9a77d8', 1, 2); P(cx + 4, cy + 1, '#9a77d8', 1, 2); }
  // headgear
  if (['king', 'queen', 'emperor'].includes(p.careerId) || p.title) { P(cx - 5, cy - ry - 1, '#f0cf60', 10, 2); for (let i = 0; i < 4; i++) P(cx - 5 + i * 3, cy - ry - 3, '#f0cf60', 1, 2); P(cx - 1, cy - ry - 1, '#e04a4a', 2, 1); }
  else if (p.cls === 'noble' && p.careerId !== 'none' && eq > 16) P(cx - 4, cy - ry, '#e8c872', 8, 1);
  if (p.careerId === 'mage' || p.careerId === 'alchemist') { P(cx - 7, cy - ry + 1, '#3a2a6a', 14, 2); for (let i = 0; i < 5; i++) P(cx - 5 + i, cy - ry - 1 - i, '#4a3a8a', 10 - i * 2, 1); P(cx, cy - ry - 4, '#f0cf60', 1, 1); }
  if (['knight', 'soldier', 'royalGuard'].includes(p.careerId)) { P(cx - rx, cy - ry + 1, '#b8c0cc', rx * 2, 3); P(cx - 1, cy - ry + 1, '#7a8290', 2, 6); }
  if (p.careerId === 'adventurer' || p.careerId === 'explorer') { P(cx - 7, cy - ry + 2, '#7a4a2a', 14, 2); P(cx - 4, cy - ry, '#8a5a32', 8, 2); }
  if (p.deathYear !== null) { ctx.fillStyle = 'rgba(40,40,60,0.55)'; ctx.fillRect(0, 0, 32, 32); }
}

export function Portrait({ person, year, size = 128, bg, className = '' }: { person: Person; year: number; size?: number; bg?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const eqBucket = Math.floor(ageEq(person, year) / 3);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    drawPortrait(ctx, person, year, bg ?? '#3a4a8a');
  }, [person, year, bg, eqBucket, person.careerId, person.title, person.deathYear]);
  return <canvas ref={ref} width={32} height={32} className={`pixelated pframe ${className}`} style={{ width: size, height: size, background: '#111' }} aria-label={`Portrait of ${person.first} ${person.last}`} />;
}
