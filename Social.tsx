import { t as tr } from '../../i18n';
import { useState } from 'react';
import { Gift, Handshake, Heart, MessageCircle, Users, UserPlus, Clock, HeartHandshake, GraduationCap } from 'lucide-react';
import { RACE_DEFS } from '../../data/races';
import { ITEM_BY_ID } from '../../data/items';
import { meetNew, propose, social, type SocialKind } from '../../engine/actions';
import { descendantsTree, describeKin, careerNameOf, type TreeNode } from '../../engine/family';
import { isAlive, isSingle } from '../../engine/lifecycle';
import { REL_STATS, relLabel, relScore, FAMILY_KINDS } from '../../engine/relationships';
import type { GameState, Person, Relation } from '../../engine/types';
import { ageOf, fmtMoney, fullName, yearLabel } from '../../engine/util';
import { Bar, Chip, Empty, PageHeader, Panel } from '../kit';
import { Portrait } from '../Portrait';
import { useMe, useStore } from '../store';
import { ageEq } from '../../engine/util';

function Node({ p, g, label, me, onClick }: { p: Person; g: GameState; label: string; me?: boolean; onClick: () => void }) {
  const dead = p.deathYear !== null;
  return (
    <button className={`tree-node ${me ? 'me' : ''} ${dead ? 'dead' : ''}`} onClick={onClick} aria-label={`${fullName(p)}, ${label}`}>
      <b>{p.first}</b><br />{p.last}<small>{label}</small><small>{p.birthYear}–{dead ? p.deathYear : ''}{!dead ? ` (${ageOf(p, g.year)})` : ''}</small><small>{tr(RACE_DEFS[p.race].name)}</small>
    </button>
  );
}
function Descendants({ n, g, onPick }: { n: TreeNode; g: GameState; onPick: (p: Person) => void }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-1.5 items-center"><Node p={n.p} g={g} me={n.p.id === g.playerId} label={n.p.id === g.playerId ? 'You' : describeKin(g, g.people[g.playerId], n.p)} onClick={() => onPick(n.p)} />{n.spouse && <><Heart size={12} className="text-red-700" /><Node p={n.spouse} g={g} label={tr('Spouse')} onClick={() => onPick(n.spouse!)} /></>}</div>
      {n.children.length > 0 && <div className="flex gap-4 items-start pt-2 border-t-2 border-[var(--parch-300)]">{n.children.map((c) => <Descendants key={c.p.id} n={c} g={g} onPick={onPick} />)}</div>}
    </div>
  );
}

export function FamilyPage() {
  const { g, p, life } = useMe();
  const [sel, setSel] = useState<Person | null>(null);
  const gp = (id: number | null) => (id !== null ? g.people[id] : undefined);
  const father = gp(p.fatherId), mother = gp(p.motherId);
  const grands = [father?.fatherId, father?.motherId, mother?.fatherId, mother?.motherId].map((i) => gp(i ?? null)).filter(Boolean) as Person[];
  const sibs = [...new Set([...(father?.childIds ?? []), ...(mother?.childIds ?? [])])].filter((i) => i !== p.id).map((i) => g.people[i]).filter(Boolean).sort((a, b) => a.birthYear - b.birthYear);
  const tree = descendantsTree(g, p, 3);
  const heirlooms = life.inventory.filter((s) => ['artifact', 'collectible'].includes(ITEM_BY_ID[s.id]?.cat));
  const detail = sel ?? p;
  return (
    <div>
      <PageHeader icon={<Users />} title={tr('Family & Dynasty')} sub={tr('House {name} — generation {n}', { name: g.dynasty.name, n: g.dynasty.generations })} />
      <div className="grid lg:grid-cols-[1fr_300px] gap-3">
        <Panel title={tr('Family Tree')} right={<span className="muted text-xs">{tr('Tap a person')}</span>}>
          <div className="tree">
            {grands.length > 0 && <div className="tree-row">{grands.map((x) => <Node key={x.id} p={x} g={g} label={describeKin(g, p, x)} onClick={() => setSel(x)} />)}</div>}
            <div className="tree-row">{[father, mother].filter(Boolean).map((x) => <Node key={x!.id} p={x!} g={g} label={describeKin(g, p, x!)} onClick={() => setSel(x!)} />)}</div>
            {sibs.length > 0 && <div className="tree-row">{sibs.map((x) => <Node key={x.id} p={x} g={g} label={describeKin(g, p, x)} onClick={() => setSel(x)} />)}</div>}
            <div className="tree-row w-full justify-start sm:justify-center"><Descendants n={{ ...tree, p }} g={g} onPick={setSel} /></div>
          </div>
          <p className="muted text-sm">{tr('Your own branch is highlighted. Dead relatives are greyed. Blood relations within three generations cannot marry.')}</p>
        </Panel>
        <div className="flex flex-col gap-3">
          <Panel title={fullName(detail)} icon={<Users size={16} />}>
            <div className="flex gap-3"><Portrait person={detail} year={g.year} size={84} bg={g.world.kingdoms[detail.kingdomId]?.color} /><div className="text-sm"><div>{tr(RACE_DEFS[detail.race].name)}{detail.mixed ? ` / ${tr(RACE_DEFS[detail.mixed].name)}` : ''} · {tr(detail.gender)}</div><div>{detail.deathYear === null ? tr('Age {n}', { n: ageOf(detail, g.year) }) : tr('Died {y} ({cause})', { y: yearLabel(detail.deathYear), cause: detail.deathCause ?? '?' })}</div><div>{tr(careerNameOf(detail))} · {tr(detail.cls)}</div><div>{tr('Wealth')} {fmtMoney(detail.id === p.id ? life.copper : detail.copper)}</div></div></div>
            <div className="flex flex-wrap gap-1 mt-2">{detail.traits.map((t) => <Chip key={t}>{t}</Chip>)}{detail.school && <Chip kind="purple">{tr('mage')}</Chip>}{detail.bloodline && <Chip kind="purple">{tr('bloodline')}</Chip>}</div>
            <p className="text-sm mt-2 muted">{tr('Ambition:')} {detail.ambition}.</p>
          </Panel>
          <Panel title={tr('Dynasty Legacy')}>
            <p><b>{tr('Family reputation:')}</b> {Math.round(g.dynasty.rep)}</p><Bar value={Math.max(0, g.dynasty.rep)} max={100} color="#7a55b8" small />
            <p className="mt-2"><b>{tr('Generations:')}</b> {g.dynasty.generations}</p>
            <p><b>{tr('Children:')}</b> {p.childIds.length} · <b>{tr('Living descendants:')}</b> {tree.children.length}</p>
            {heirlooms.length > 0 && <p className="mt-1"><b>{tr('Heirlooms:')}</b> {heirlooms.map((h) => ITEM_BY_ID[h.id].name).join(', ')}</p>}
            {g.pastLives.length > 0 && <><div className="divider" /><b>{tr('Past lives')}</b>{g.pastLives.map((l, i) => <div key={i} className="text-sm">{tr(l.name)} ({l.birthYear}–{l.deathYear}) — <i>{l.ending}</i></div>)}</>}
          </Panel>
        </div>
      </div>
    </div>
  );
}

const GROUPS: { title: string; kinds: Relation['kind'][] }[] = [
  { title: 'Partner', kinds: ['spouse', 'lover'] },
  { title: 'Family', kinds: ['father', 'mother', 'sibling', 'child', 'relative'] },
  { title: 'Friends & Allies', kinds: ['friend', 'companion', 'ally'] },
  { title: 'Mentors & Students', kinds: ['mentor', 'teacher', 'student'] },
  { title: 'Rivals', kinds: ['rival'] },
];

function RelCard({ rel, o }: { rel: Relation; o: Person }) {
  const { g, p, life } = useMe();
  const { act } = useStore();
  const dead = o.deathYear !== null;
  const noAP = life.ap < 1;
  const doSoc = (k: SocialKind) => act((gg, r) => social(gg, r, o.id, k));
  const fam = FAMILY_KINDS.includes(rel.kind);
  const eqA = ageEq(p, g.year), eqB = ageEq(o, g.year);
  const canRomance = !dead && !fam && eqA >= 17 && eqB >= 17 && rel.kind !== 'rival' && rel.kind !== 'student' && isSingle(g, p) && isSingle(g, o);
  const label = describeKin(g, p, o);
  return (
    <div className="p-2.5 bg-[var(--parch-50)] border-2 border-[var(--parch-300)] anim-fade">
      <div className="flex gap-2.5">
        <Portrait person={o} year={g.year} size={64} bg={g.world.kingdoms[o.kingdomId]?.color} />
        <div className="min-w-0 flex-1">
          <div className="font-bold leading-tight truncate">{fullName(o)}</div>
          <div className="text-sm muted">{rel.kind === 'friend' || rel.kind === 'rival' || rel.kind === 'lover' || rel.kind === 'ally' || rel.kind === 'mentor' || rel.kind === 'teacher' || rel.kind === 'student' || rel.kind === 'companion' ? tr(rel.kind) : tr(label)} · {dead ? tr('died {y}', { y: o.deathYear ?? '' }) : tr('age {n}', { n: ageOf(o, g.year) })} · {tr(RACE_DEFS[o.race].name)}</div>
          <div className="text-xs muted truncate">{careerNameOf(o)} · {o.traits.join(', ')}</div>
          <Chip kind={relScore(rel) > 55 ? 'green' : relScore(rel) < 25 ? 'red' : ''}>{relLabel(rel)}</Chip>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1.5 mt-2">{REL_STATS.map((k) => <div key={k} title={`${k}: ${Math.round(rel[k])}`}><div className="pixel text-[0.5rem] muted truncate">{k}</div><Bar value={rel[k]} small color={k === 'conflict' ? '#b03a3a' : k === 'affection' ? '#d8607a' : k === 'trust' ? '#4a8ac8' : k === 'respect' ? '#9a77d8' : '#d4a63c'} /></div>)}</div>
      {!dead && (
        <div className="flex flex-wrap gap-1 mt-2">
          <button className="btn btn-xs" disabled={noAP} onClick={() => doSoc('time')}><Clock size={11} /> {tr('Time')}</button>
          <button className="btn btn-xs" disabled={noAP || life.copper < 3000} title={tr('Costs 30 silver')} onClick={() => doSoc('gift')}><Gift size={11} /> {tr('Gift')}</button>
          <button className="btn btn-xs" disabled={noAP} onClick={() => doSoc('confide')}><MessageCircle size={11} /> {tr('Confide')}</button>
          <button className="btn btn-xs" disabled={noAP} onClick={() => doSoc('help')}><Handshake size={11} /> {tr('Ask help')}</button>
          {rel.conflict > 15 && <button className="btn btn-xs btn-parch" disabled={noAP} onClick={() => doSoc('apologize')}>{tr('Make amends')}</button>}
          {(rel.kind === 'mentor' || rel.kind === 'teacher') && <button className="btn btn-xs btn-parch" disabled={noAP} onClick={() => doSoc('lesson')}><GraduationCap size={11} /> {tr('Lesson')}</button>}
          {canRomance && <button className="btn btn-xs btn-parch" disabled={noAP} onClick={() => doSoc('court')}><Heart size={11} /> {tr('Court')}</button>}
          {canRomance && <button className="btn btn-xs btn-danger" disabled={noAP} onClick={() => act((gg, r) => propose(gg, r, o.id))}><HeartHandshake size={11} /> {tr('Propose')}</button>}
        </div>
      )}
    </div>
  );
}

export function RelationshipsPage() {
  const { g, life } = useMe();
  const { act } = useStore();
  const byGroup = GROUPS.map((gr) => ({ ...gr, items: life.relations.filter((r) => gr.kinds.includes(r.kind) && g.people[r.npcId]).sort((a, b) => Number(isAlive(g.people[b.npcId])) - Number(isAlive(g.people[a.npcId])) || relScore(b) - relScore(a)) }));
  return (
    <div>
      <PageHeader icon={<Heart />} title={tr('Relationships')} sub={tr('Trust, affection, respect, familiarity and conflict — each bond has its own history.')} />
      <div className="flex items-center gap-3 flex-wrap mb-3">
        <button className="btn" disabled={life.ap < 1} onClick={() => act((gg, r) => meetNew(gg, r))}><UserPlus size={16} /> {tr('Seek out someone new')}</button>
        <span className="text-[var(--parch-100)]">{tr('Actions left this year:')} <b>{life.ap}</b>/3</span>
      </div>
      <div className="flex flex-col gap-4">
        {byGroup.map((gr) => gr.items.length > 0 && (
          <Panel key={gr.title} title={`${tr(gr.title)} (${gr.items.length})`}>
            <div className="grid md:grid-cols-2 gap-2.5">{gr.items.map((r) => <RelCard key={r.npcId} rel={r} o={g.people[r.npcId]} />)}</div>
          </Panel>
        ))}
        {life.relations.length === 0 && <Panel><Empty>{tr('You have no relationships yet.')}</Empty></Panel>}
      </div>
    </div>
  );
}
