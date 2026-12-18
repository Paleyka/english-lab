import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Presentation, Plus, Save, Share2, Printer, FileCheck2, Trash2, Upload, Play, ArrowUp, ArrowDown, X, ClipboardList, Copy, PencilLine } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, Toggle, Modal, Tabs, Empty, Badge, cx } from '../components/ui';
import { TopicPicker } from '../components/TopicPicker';
import { pickQuestions } from '../lib/sessions';
import { resolveMany } from '../lib/content';
import { useStart } from '../lib/useStart';
import { useProfile, useStore, type Collection } from '../store/useStore';
import { TYPE_LABEL } from '../lib/variants';
import { expectedText } from '../lib/grade';
import { shuffle, uid } from '../lib/random';
import { encodeShare, shareUrl } from '../lib/share';
import { importText, normaliseQuestion, CSV_TEMPLATE } from '../lib/importers';
import type { ExerciseType, Level, Question } from '../types';

type Tab = 'build' | 'collections' | 'create' | 'import';

export default function Teacher() {
  const [tab, setTab] = useState<Tab>('build');
  return (
    <div>
      <PageHeader title="Teacher Mode" subtitle="Build exercise sets for online lessons, present one question at a time, create homework links and printable worksheets." />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { id: 'build', label: 'Build a set' },
          { id: 'collections', label: 'My sets & homework' },
          { id: 'create', label: 'Write exercises' },
          { id: 'import', label: 'Import JSON / CSV' },
        ]}
      />
      {tab === 'build' && <Builder onSaved={() => setTab('collections')} />}
      {tab === 'collections' && <Collections />}
      {tab === 'create' && <Creator />}
      {tab === 'import' && <Importer />}
    </div>
  );
}

const TYPES = (Object.keys(TYPE_LABEL) as ExerciseType[]).filter((t) => t !== 'flashcard');

function Builder({ onSaved }: { onSaved: () => void }) {
  const p = useProfile();
  const update = useStore((s) => s.update);
  const [topics, setTopics] = useState<string[]>([]);
  const [types, setTypes] = useState<ExerciseType[]>([]);
  const [count, setCount] = useState(12);
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const [items, setItems] = useState<Question[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [includeCustom, setIncludeCustom] = useState(true);
  const generate = async () => {
    setBusy(true);
    let qs = await pickQuestions({ topicIds: topics, count, types, difficulty: diff ? [diff] : undefined });
    if (includeCustom && p.custom.length && !topics.length) qs = [...qs, ...p.custom].slice(0, count);
    setItems(qs);
    setBusy(false);
  };
  const move = (k: number, d: number) => {
    const a = items.slice();
    const [x] = a.splice(k, 1);
    a.splice(k + d, 0, x);
    setItems(a);
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <Card className="p-5">
          <h3 className="font-bold mb-3">1 · Topics</h3>
          <TopicPicker value={topics} onChange={setTopics} />
        </Card>
        <Card className="p-5 space-y-4">
          <h3 className="font-bold">2 · Settings</h3>
          <div>
            <div className="text-sm font-semibold mb-2">Exercise types</div>
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button key={t} onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} className={cx('px-2.5 py-1 rounded-[9px] border text-xs font-medium', types.includes(t) ? 'bg-primary text-white border-primary' : 'border-line')}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Difficulty</div>
            <Segmented value={diff} onChange={setDiff} options={[{ value: 0, label: 'Any' }, { value: 1, label: 'Easy' }, { value: 2, label: 'Medium' }, { value: 3, label: 'Hard' }]} />
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Questions</div>
            <Segmented value={count} onChange={setCount} options={[6, 12, 20, 30].map((n) => ({ value: n, label: n }))} />
          </div>
          {p.custom.length > 0 && <Toggle checked={includeCustom} onChange={setIncludeCustom} label={`Include my own exercises (${p.custom.length})`} />}
          <Button className="w-full" onClick={generate} disabled={busy} data-testid="generate-set">
            <Plus size={16} /> Generate selection
          </Button>
        </Card>
      </div>
      <Card className="p-5 lg:col-span-3">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="font-bold flex-1">3 · Review and save ({items.length})</h3>
          {items.length > 1 && (
            <Button size="sm" variant="ghost" onClick={() => setItems(shuffle(items))}>
              Shuffle
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <Empty icon={<ClipboardList />} title="No questions yet" text="Choose topics and settings, then generate a selection. You can remove and reorder questions before saving." />
        ) : (
          <>
            <ol className="space-y-1.5 max-h-[28rem] overflow-auto scrollbar-thin pr-1">
              {items.map((q, k) => (
                <li key={q.id} className="flex items-start gap-2 p-2.5 rounded-[12px] border border-line text-sm">
                  <span className="text-mute w-6 text-right">{k + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{q.title || q.original || q.question}</div>
                    <div className="text-xs text-mute">
                      {q.topic} · {TYPE_LABEL[q.type]} · <span className="text-good">{expectedText(q)}</span>
                    </div>
                  </div>
                  <button className="p-1 text-mute hover:text-ink disabled:opacity-20" disabled={k === 0} onClick={() => move(k, -1)} aria-label="Move up">
                    <ArrowUp size={14} />
                  </button>
                  <button className="p-1 text-mute hover:text-ink disabled:opacity-20" disabled={k === items.length - 1} onClick={() => move(k, 1)} aria-label="Move down">
                    <ArrowDown size={14} />
                  </button>
                  <button className="p-1 text-mute hover:text-bad" onClick={() => setItems(items.filter((x) => x !== q))} aria-label="Remove">
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <input className="input flex-1" placeholder="Name of the set, e.g. “Lesson 12 — Narrative tenses”" value={name} onChange={(e) => setName(e.target.value)} data-testid="set-name" />
              <Button
                disabled={!name.trim()}
                data-testid="save-set"
                onClick={() => {
                  const ids = items.map((q) => q.id);
                  const customs = items.filter((q) => q.custom);
                  update((pp) => {
                    pp.collections.unshift({ id: uid('c'), name: name.trim(), createdAt: Date.now(), questionIds: ids });
                    for (const c of customs) if (!pp.custom.some((x) => x.id === c.id)) pp.custom.push(c);
                  });
                  setItems([]);
                  setName('');
                  onSaved();
                }}
              >
                <Save size={16} /> Save set
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function Collections() {
  const p = useProfile();
  const update = useStore((s) => s.update);
  const start = useStart();
  const nav = useNavigate();
  const [present, setPresent] = useState<Collection | null>(null);
  const [share, setShare] = useState<{ c: Collection; url?: string } | null>(null);
  const [autoCheck, setAutoCheck] = useState(false);
  const [hide, setHide] = useState(true);
  const [shuffleQ, setShuffleQ] = useState(false);
  const [shuffleO, setShuffleO] = useState(true);
  const [due, setDue] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  const run = async (c: Collection) => {
    let qs = await resolveMany(c.questionIds, p.custom);
    if (shuffleQ) qs = shuffle(qs);
    if (!shuffleO) qs = qs.map((q) => ({ ...q, options: q.options && q.type !== 'correct_incorrect' ? [...q.options].sort() : q.options }));
    start({ kind: 'teacher', mode: 'teacher', autoCheck, showAnswers: !hide, hints: true, title: c.name, fontScale: 1.25 }, qs);
  };
  const makeLink = async (c: Collection, homework: boolean) => {
    const custom = p.custom.filter((q) => c.questionIds.includes(q.id));
    const code = await encodeShare({ v: 1, name: c.name, ids: c.questionIds, custom, homework: homework ? { due: due || undefined, note: note || undefined } : undefined });
    setShare({ c, url: shareUrl(code) });
    if (homework) update((pp) => void (pp.collections.find((x) => x.id === c.id)!.homework = { due, note }));
  };
  if (!p.collections.length) return <Card><Empty icon={<Presentation />} title="No saved sets" text="Build a set in the first tab and save it. It will appear here." /></Card>;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {p.collections.map((c) => (
        <Card key={c.id} className="p-5">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <h3 className="font-bold">{c.name}</h3>
              <div className="text-xs text-mute">
                {c.questionIds.length} questions · {new Date(c.createdAt).toLocaleDateString('en-GB')}
                {c.homework?.due ? ` · homework due ${c.homework.due}` : ''}
              </div>
            </div>
            {c.homework && <Badge color="tests">Homework</Badge>}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button size="sm" onClick={() => setPresent(c)} data-testid="present">
              <Presentation size={14} /> Present
            </Button>
            <Button size="sm" variant="outline" onClick={async () => start({ kind: 'collection', title: c.name }, await resolveMany(c.questionIds, p.custom))}>
              <Play size={14} /> Practise
            </Button>
            <Button size="sm" variant="outline" onClick={() => (setShare({ c }), setDue(c.homework?.due || ''), setNote(c.homework?.note || ''))} data-testid="share">
              <Share2 size={14} /> Link / homework
            </Button>
            <Button size="sm" variant="outline" onClick={() => nav(`/print/worksheet?c=${c.id}`)}>
              <Printer size={14} /> PDF
            </Button>
            <Button size="sm" variant="outline" onClick={() => nav(`/print/answers?c=${c.id}`)}>
              <FileCheck2 size={14} /> Answer key
            </Button>
            <Button size="sm" variant="ghost" onClick={() => window.confirm(`Delete “${c.name}”?`) && update((pp) => void (pp.collections = pp.collections.filter((x) => x.id !== c.id)))} aria-label="Delete set">
              <Trash2 size={14} />
            </Button>
          </div>
        </Card>
      ))}
      <Modal open={!!present} onClose={() => setPresent(null)} title={`Present: ${present?.name}`}>
        <div className="space-y-3">
          <Toggle checked={!autoCheck} onChange={(v) => setAutoCheck(!v)} label="Disable automatic checking (reveal manually)" />
          <Toggle checked={hide} onChange={setHide} label="Hide correct answers until revealed" />
          <Toggle checked={shuffleQ} onChange={setShuffleQ} label="Shuffle questions" />
          <Toggle checked={shuffleO} onChange={setShuffleO} label="Shuffle answer options" />
          <p className="text-xs text-mute">In the presenter: large text (use the “Aa” button to change size), full screen, jump to any question, Explain and Discuss buttons. Press Esc to leave full screen.</p>
          <Button className="w-full" onClick={() => present && run(present)} data-testid="start-present">
            Start presenting
          </Button>
        </div>
      </Modal>
      <Modal open={!!share} onClose={() => (setShare(null), setCopied(false))} title={`Share “${share?.c.name}”`}>
        <div className="space-y-3">
          <p className="text-sm text-mute">The link contains the whole set, so it works without accounts or a server. Students open it, do the exercises, and their results are saved in their own browser.</p>
          <label className="block text-sm font-semibold">
            Due date (optional)
            <input type="date" className="input w-full mt-1" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Note for the student (optional)
            <textarea className="input w-full mt-1" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => share && makeLink(share.c, false)} data-testid="make-link">
              Share link
            </Button>
            <Button onClick={() => share && makeLink(share.c, true)}>Create homework link</Button>
          </div>
          {share?.url && (
            <div className="flex gap-2">
              <input readOnly className="input flex-1 text-xs" value={share.url} data-testid="share-url" onFocus={(e) => e.target.select()} />
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(share.url!).then(() => setCopied(true));
                }}
              >
                <Copy size={14} /> {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

const CREATE_TYPES: { value: ExerciseType; label: string }[] = [
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'fill_gap', label: 'Fill in the gap' },
  { value: 'find_mistake', label: 'Find the mistake' },
  { value: 'transformation', label: 'Transformation' },
  { value: 'sentence_builder', label: 'Sentence builder' },
];

function Creator() {
  const p = useProfile();
  const update = useStore((s) => s.update);
  const [type, setType] = useState<ExerciseType>('multiple_choice');
  const [f, setF] = useState({ question: '', options: '', correct: '', acceptable: '', explanation: '', hint: '', original: '', keyword: '', topic: 'My exercises', level: 'B1' as Level });
  const [msg, setMsg] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const save = () => {
    const raw: Record<string, unknown> = { type, question: f.question, explanation: f.explanation || undefined, hint: f.hint || undefined, topic: f.topic, level: f.level, acceptable: f.acceptable ? f.acceptable.split('|').map((s) => s.trim()) : undefined };
    if (type === 'multiple_choice') {
      const opts = f.options.split('|').map((s) => s.trim()).filter(Boolean);
      raw.options = [f.correct.trim(), ...opts.filter((o) => o !== f.correct.trim())];
      raw.correctAnswer = f.correct.trim();
    } else if (type === 'find_mistake') {
      raw.text = f.question;
      raw.instruction = 'Click the incorrect word or phrase, then correct it. If the sentence is correct, choose “No mistakes”.';
    } else if (type === 'transformation') {
      Object.assign(raw, { original: f.original, keyword: f.keyword, frame: f.question, correctAnswer: f.correct, instruction: 'Complete the second sentence so that it means the same as the first. Use the word in capitals.' });
    } else if (type === 'sentence_builder') {
      Object.assign(raw, { correctAnswer: f.correct, instruction: 'Put the words in the correct order to make a sentence.' });
    } else raw.correctAnswer = f.correct.trim();
    if (type === 'fill_gap') raw.instruction = 'Complete the sentence.';
    const { questions, errors } = importText(JSON.stringify([raw]), 'json');
    if (errors.length || !questions.length) return setMsg(errors.join('; ') || 'Please complete all required fields.');
    update((pp) => void pp.custom.unshift(questions[0]));
    setMsg('Saved! It is now available in Teacher Mode sets and Custom Practice.');
    setF({ ...f, question: '', options: '', correct: '', acceptable: '', explanation: '', hint: '', original: '', keyword: '' });
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5 space-y-3">
        <Segmented value={type} onChange={setType} options={CREATE_TYPES} />
        {type === 'transformation' && (
          <>
            <input className="input w-full" placeholder="Original sentence" value={f.original} onChange={set('original')} />
            <input className="input w-full" placeholder="KEYWORD" value={f.keyword} onChange={set('keyword')} />
          </>
        )}
        {type !== 'sentence_builder' && (
          <textarea className="input w-full" rows={2} value={f.question} onChange={set('question')} data-testid="create-question" placeholder={type === 'find_mistake' ? 'Mark the error like this: She suggested [to go>going] to the cinema.' : type === 'transformation' ? 'Second sentence with ___ for the gap' : 'Sentence with ___ for the gap'} />
        )}
        {type === 'multiple_choice' && <input className="input w-full" placeholder="Wrong options separated by | (e.g. live|lived|am living)" value={f.options} onChange={set('options')} data-testid="create-options" />}
        {type !== 'find_mistake' && <input className="input w-full" placeholder={type === 'sentence_builder' ? 'The full correct sentence' : 'Correct answer'} value={f.correct} onChange={set('correct')} data-testid="create-correct" />}
        {(type === 'fill_gap' || type === 'transformation' || type === 'sentence_builder') && <input className="input w-full" placeholder="Other accepted answers separated by |" value={f.acceptable} onChange={set('acceptable')} />}
        <textarea className="input w-full" rows={2} placeholder="Explanation" value={f.explanation} onChange={set('explanation')} />
        <input className="input w-full" placeholder="Hint (optional)" value={f.hint} onChange={set('hint')} />
        <div className="flex gap-2">
          <input className="input flex-1" placeholder="Topic" value={f.topic} onChange={set('topic')} />
          <select className="input" value={f.level} onChange={set('level')}>
            {['B1', 'B1+', 'B2', 'B2+'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        <Button onClick={save} data-testid="create-save">
          <PencilLine size={16} /> Save exercise
        </Button>
        {msg && <p className={cx('text-sm', msg.startsWith('Saved') ? 'text-good' : 'text-bad')}>{msg}</p>}
      </Card>
      <MyExercises list={p.custom} onDelete={(id) => update((pp) => void (pp.custom = pp.custom.filter((q) => q.id !== id)))} />
    </div>
  );
}

function MyExercises({ list, onDelete }: { list: Question[]; onDelete: (id: string) => void }) {
  const start = useStart();
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold">My exercises ({list.length})</h3>
        {list.length > 0 && (
          <Button size="sm" variant="outline" onClick={() => start({ kind: 'custom-own', title: 'My exercises' }, list)}>
            <Play size={14} /> Try them
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-mute">Exercises you write or import appear here.</p>
      ) : (
        <ul className="space-y-1.5 max-h-96 overflow-auto scrollbar-thin">
          {list.map((q) => (
            <li key={q.id} className="flex items-start gap-2 text-sm p-2 rounded-[10px] border border-line">
              <div className="flex-1 min-w-0">
                <div className="truncate">{q.original || q.question || String(q.correctAnswer)}</div>
                <div className="text-xs text-mute">
                  {TYPE_LABEL[q.type]} · {q.topic}
                </div>
              </div>
              <button onClick={() => onDelete(q.id)} className="p-1 text-mute hover:text-bad" aria-label="Delete">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Importer() {
  const update = useStore((s) => s.update);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<'json' | 'csv'>('json');
  const [res, setRes] = useState<{ n: number; errors: string[] } | null>(null);
  useEffect(() => setRes(null), [text, kind]);
  const sample = kind === 'csv' ? CSV_TEMPLATE : JSON.stringify([normaliseQuestion({ id: 'my_pp_001', type: 'multiple_choice', topic: 'Present Perfect', level: 'B1', question: 'I _____ this company since 2019.', options: ['have worked for', 'work for', 'worked for', 'am working for'], correctAnswer: 'have worked for', explanation: 'We use the Present Perfect for situations that started in the past and continue in the present.', hint: "Pay attention to the word 'since'." })].map(({ id, type, topic, level, question, options, correctAnswer, explanation, hint }) => ({ id, type, topic, level, question, options, correctAnswer, explanation, hint })), null, 2);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5 space-y-3">
        <Segmented value={kind} onChange={setKind} options={[{ value: 'json', label: 'JSON' }, { value: 'csv', label: 'CSV' }]} />
        <textarea className="input w-full font-mono text-xs" rows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Paste ${kind.toUpperCase()} here or load a file`} data-testid="import-text" />
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex">
            <input type="file" accept=".json,.csv,.txt" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setKind(f.name.endsWith('.csv') ? 'csv' : 'json'); setText(await f.text()); } }} />
            <span className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] border border-line text-sm font-semibold hover:bg-soft">
              <Upload size={16} /> Load file
            </span>
          </label>
          <Button
            disabled={!text.trim()}
            data-testid="import-btn"
            onClick={() => {
              const r = importText(text, kind);
              if (r.questions.length) update((pp) => void pp.custom.unshift(...r.questions.map((q) => ({ ...q, id: pp.custom.some((x) => x.id === q.id) ? uid('custom') : q.id }))));
              setRes({ n: r.questions.length, errors: r.errors });
            }}
          >
            Import
          </Button>
          <Button variant="ghost" onClick={() => setText(sample)}>
            Insert example
          </Button>
        </div>
        {res && (
          <div className="text-sm">
            <p className={res.n ? 'text-good font-semibold' : 'text-bad'}>Imported {res.n} exercise(s).</p>
            {res.errors.map((e) => (
              <p key={e} className="text-bad text-xs">
                {e}
              </p>
            ))}
          </div>
        )}
      </Card>
      <Card className="p-5 text-sm space-y-2">
        <h3 className="font-bold">Format</h3>
        <p>JSON: an array of objects with the same fields as the built-in database — <code>type, question, options, correctAnswer, acceptable, explanation, hint, example, discussion, level, topic</code>. For <code>find_mistake</code> mark errors as <code>[wrong&gt;right]</code>. For <code>transformation</code> add <code>original, keyword, frame</code>.</p>
        <p>CSV: a header row and one exercise per line. Separate options and alternative answers with <code>|</code>.</p>
        <p className="text-mute">Every import is validated: duplicate options, missing answers and answers that are not among the options are rejected with a clear message.</p>
      </Card>
    </div>
  );
}
