import { useState } from 'react';
import { Wand2, Copy, Save, Trash2, Play, Server, ClipboardPaste } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, cx } from '../components/ui';
import { useProfile, useStore } from '../store/useStore';
import { importText } from '../lib/importers';
import { useStart } from '../lib/useStart';
import { TYPE_LABEL } from '../lib/variants';
import { uid } from '../lib/random';
import type { Level, Question } from '../types';

const AI_TYPES = ['multiple_choice', 'fill_gap', 'correct_incorrect', 'find_mistake', 'transformation', 'sentence_builder'] as const;

export default function AIGenerator() {
  const p = useProfile();
  const update = useStore((s) => s.update);
  const start = useStart();
  const [f, setF] = useState({ category: 'grammar', topic: 'Present Perfect and Past Simple', level: 'B2' as Level, count: 10, context: 'a student working in finance: budgeting, investments and unexpected expenses', difficulty: 'mixed', vocabulary: '', variety: p.settings.variety, request: '' });
  const [types, setTypes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [items, setItems] = useState<Question[]>([]);
  const [paste, setPaste] = useState('');
  const [name, setName] = useState('');
  const [saved, setSaved] = useState('');
  const endpoint = p.settings.aiEndpoint;

  const accept = (raw: unknown[]) => {
    const { questions, errors } = importText(JSON.stringify(raw.map((r) => ({ ...(r as object), topic: f.topic, level: f.level, category: f.category, text: (r as { question?: string }).question, frame: (r as { question?: string }).question }))), 'json', { topic: f.topic, level: f.level });
    setItems(questions.map((q) => ({ ...q, id: uid('ai'), sourceId: '' })).map((q) => ({ ...q, sourceId: q.id, tags: ['ai', ...q.tags] })));
    setErr(errors.length ? `${errors.length} item(s) were rejected by the validator: ${errors.slice(0, 3).join('; ')}` : '');
  };

  const prompt = `Create ${f.count} ${f.category} exercises on "${f.topic}" for a ${f.level} learner. Context: ${f.context || 'everyday life'}. Difficulty: ${f.difficulty}. ${f.vocabulary ? `Target vocabulary: ${f.vocabulary}. ` : ''}Use ${f.variety === 'AmE' ? 'American' : 'British'} English. Exercise types: ${types.length ? types.join(', ') : AI_TYPES.join(', ')}. ${f.request}
Return ONLY a JSON array. Each object: {"type", "question" (one gap as ___, or for find_mistake mark the error as [wrong>right]), "options" (4 for multiple_choice), "correctAnswer", "acceptable" (array of other correct answers), "explanation", "hint", "example", "discussion", "original" and "keyword" (for transformation)}.`;

  const generate = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, types }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      accept(data.questions || []);
    } catch (e) {
      setErr(`Generation failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const edit = (k: number, patch: Partial<Question>) => setItems(items.map((q, i) => (i === k ? { ...q, ...patch } : q)));

  return (
    <div>
      <PageHeader title="AI Exercise Generator" subtitle="Describe what you need and turn the result into an interactive, editable exercise set. The regular course never needs AI." />
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="p-5 lg:col-span-2 space-y-3 h-fit">
          <Segmented value={f.category} onChange={(v) => setF({ ...f, category: v })} options={[{ value: 'grammar', label: 'Grammar' }, { value: 'vocabulary', label: 'Vocabulary' }]} />
          <label className="block text-sm font-semibold">
            Topic
            <input className="input w-full mt-1" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-semibold">
              Level
              <select className="input w-full mt-1" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as Level })}>
                {['B1', 'B1+', 'B2', 'B2+'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
                <option value="B2+">C1</option>
              </select>
            </label>
            <label className="text-sm font-semibold">
              Questions
              <input type="number" min={1} max={40} className="input w-full mt-1" value={f.count} onChange={(e) => setF({ ...f, count: Number(e.target.value) })} />
            </label>
          </div>
          <div>
            <div className="text-sm font-semibold mb-1">Exercise types</div>
            <div className="flex flex-wrap gap-1.5">
              {AI_TYPES.map((t) => (
                <button key={t} onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} className={cx('px-2.5 py-1 rounded-[9px] border text-xs font-medium', types.includes(t) ? 'bg-primary text-white border-primary' : 'border-line')}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
          <label className="block text-sm font-semibold">
            Context
            <input className="input w-full mt-1" value={f.context} onChange={(e) => setF({ ...f, context: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">
            Target vocabulary
            <input className="input w-full mt-1" placeholder="e.g. budget, overspend, revenue" value={f.vocabulary} onChange={(e) => setF({ ...f, vocabulary: e.target.value })} />
          </label>
          <div className="flex gap-2 items-center">
            <Segmented value={f.difficulty} onChange={(v) => setF({ ...f, difficulty: v })} options={['easy', 'mixed', 'hard'].map((d) => ({ value: d, label: d }))} />
            <Segmented value={f.variety} onChange={(v) => setF({ ...f, variety: v })} options={[{ value: 'BrE', label: 'BrE' }, { value: 'AmE', label: 'AmE' }]} />
          </div>
          <label className="block text-sm font-semibold">
            Free request (optional)
            <textarea className="input w-full mt-1" rows={2} value={f.request} onChange={(e) => setF({ ...f, request: e.target.value })} placeholder="Generate 20 exercises on the Present Perfect and Past Simple for a B2 student working in finance…" />
          </label>
          {endpoint ? (
            <Button className="w-full" onClick={generate} disabled={busy || !f.topic.trim()}>
              <Wand2 size={16} /> {busy ? 'Generating…' : 'Generate'}
            </Button>
          ) : (
            <div className="rounded-[12px] bg-soft p-3 text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Server size={15} /> No AI server connected
              </div>
              <p className="text-mute">Connect the secure endpoint from <code>server/ai-server.mjs</code> in Settings, or copy the prompt into any AI assistant and paste the JSON answer below.</p>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard?.writeText(prompt)}>
                <Copy size={14} /> Copy prompt
              </Button>
            </div>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold flex items-center gap-2">
              <ClipboardPaste size={15} /> Paste a JSON result
            </summary>
            <textarea className="input w-full mt-2 font-mono text-xs" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='[{"type":"multiple_choice", ...}]' />
            <Button size="sm" className="mt-2" disabled={!paste.trim()} onClick={() => {
              try {
                const m = paste.match(/\[[\s\S]*\]/);
                const data = JSON.parse(m ? m[0] : paste);
                accept(Array.isArray(data) ? data : data.questions || []);
              } catch (e) {
                setErr('Could not read that JSON: ' + (e as Error).message);
              }
            }}>
              Load
            </Button>
          </details>
          {err && <p className="text-sm text-bad">{err}</p>}
        </Card>
        <Card className="p-5 lg:col-span-3">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold">Preview & edit ({items.length})</h3>
            {items.length > 0 && (
              <Button size="sm" variant="outline" onClick={() => start({ kind: 'ai-preview', title: `AI: ${f.topic}` }, items)}>
                <Play size={14} /> Try it
              </Button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-mute">Generated exercises appear here. You can edit the text, answers and explanations before saving.</p>
          ) : (
            <>
              <div className="space-y-3 max-h-[36rem] overflow-auto scrollbar-thin pr-1">
                {items.map((q, k) => (
                  <div key={q.id} className="rounded-[14px] border border-line p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs text-mute">
                      <span>
                        {k + 1}. {TYPE_LABEL[q.type]}
                      </span>
                      <button onClick={() => setItems(items.filter((x) => x !== q))} className="hover:text-bad" aria-label="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {q.original !== undefined && q.type === 'transformation' && <input className="input w-full text-sm" value={q.original} onChange={(e) => edit(k, { original: e.target.value })} />}
                    {q.type !== 'sentence_builder' && q.type !== 'find_mistake' && <input className="input w-full text-sm font-medium" value={q.question} onChange={(e) => edit(k, { question: e.target.value, frame: q.type === 'transformation' ? e.target.value : q.frame })} />}
                    {q.type === 'find_mistake' && <p className="text-sm font-medium">{q.question}</p>}
                    {q.options && q.type === 'multiple_choice' && <input className="input w-full text-sm" value={q.options.join(' | ')} onChange={(e) => edit(k, { options: e.target.value.split('|').map((s) => s.trim()) })} />}
                    <div className="flex gap-2 text-sm">
                      <span className="text-mute self-center">Answer:</span>
                      <input className="input flex-1 text-sm text-good" value={String(Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer)} onChange={(e) => edit(k, { correctAnswer: e.target.value, tokens: q.type === 'sentence_builder' ? e.target.value.replace(/[.?!]$/, '').split(/\s+/) : q.tokens })} />
                    </div>
                    <textarea className="input w-full text-xs" rows={2} value={q.explanation} onChange={(e) => edit(k, { explanation: e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 mt-4">
                <input className="input flex-1" placeholder="Name of the set" value={name} onChange={(e) => setName(e.target.value)} />
                <Button
                  disabled={!name.trim()}
                  onClick={() => {
                    update((pp) => {
                      pp.custom.unshift(...items);
                      pp.collections.unshift({ id: uid('c'), name: name.trim(), createdAt: Date.now(), questionIds: items.map((q) => q.id) });
                    });
                    setSaved(`Saved “${name.trim()}” to Teacher Mode → My sets.`);
                    setItems([]);
                    setName('');
                  }}
                >
                  <Save size={16} /> Save set
                </Button>
              </div>
            </>
          )}
          {saved && <p className="text-sm text-good mt-3">{saved}</p>}
        </Card>
      </div>
    </div>
  );
}
