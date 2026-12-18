import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { useProfile } from '../store/useStore';
import { resolveMany } from '../lib/content';
import { expectedText, correctSentence } from '../lib/grade';
import { Button } from '../components/ui';
import { shuffle } from '../lib/random';
import type { Question } from '../types';

function Body({ q }: { q: Question }) {
  switch (q.type) {
    case 'multiple_choice':
    case 'click_option':
    case 'drag_drop':
    case 'context_detective':
    case 'odd_one_out':
    case 'multi_select':
      return (
        <>
          {q.context && <p className="italic text-sm">{q.context}</p>}
          <p>{q.question.replace(/_{3,}/, '__________')}</p>
          <p className="text-sm mt-1">{(q.options || []).map((o, k) => `${String.fromCharCode(97 + k)}) ${o}`).join('     ')}</p>
        </>
      );
    case 'fill_gap':
      return <p>{q.question.replace(/_{3,}/, `__________${q.base ? ` (${q.base})` : ''}`)}</p>;
    case 'correct_incorrect':
      return <p>{q.question} &nbsp; ☐ correct ☐ incorrect</p>;
    case 'find_mistake':
      return <p>{q.question} &nbsp; <span className="text-sm">(Find and correct the mistake, or write “correct”.)</span></p>;
    case 'transformation':
      return (
        <>
          <p>{q.original}</p>
          <p className="font-bold text-sm">{q.keyword}</p>
          <p>{q.frame?.replace(/_{3,}/, '______________________')}</p>
        </>
      );
    case 'sentence_builder':
      return <p>{shuffle(q.tokens || [], q.id).join(' / ')}</p>;
    case 'matching':
    case 'meaning_difference': {
      const right = shuffle(q.pairs || [], q.id);
      return (
        <div className="grid grid-cols-2 gap-4 text-sm">
          <ol className="list-decimal pl-5">{(q.pairs || []).map(([l]) => <li key={l}>{l}</li>)}</ol>
          <ol className="list-[lower-alpha] pl-5">{right.map(([, r]) => <li key={r}>{r}</li>)}</ol>
        </div>
      );
    }
    case 'sorting':
      return (
        <>
          <p className="text-sm">Categories: {Object.keys(q.groups || {}).join(' / ')}</p>
          <p>{shuffle(Object.values(q.groups || {}).flat(), q.id).join(', ')}</p>
        </>
      );
    case 'interactive_text':
    case 'error_paragraph':
    case 'dialogue': {
      const text = q.type === 'error_paragraph' ? q.question + ': ' + (q.tokens || []).join(' ').replace(/\s+([,.!?;:])/g, '$1') : q.type === 'dialogue' ? (q.lines || []).map((l) => `${l.speaker}: ${l.text}`).join('\n') : q.text || '';
      return (
        <p className="whitespace-pre-line text-sm leading-7">
          {text.replace(/\{\{(\d+)\}\}/g, (_x, n) => {
            const g = q.gaps![Number(n)];
            return `(${Number(n) + 1}) ________${g.options ? ` [${g.options.slice().sort().join(' / ')}]` : g.base ? ` (${g.base})` : ''}`;
          })}
        </p>
      );
    }
    default:
      return <p>{q.question}</p>;
  }
}

export default function PrintView() {
  const { mode } = useParams();
  const [sp] = useSearchParams();
  const p = useProfile();
  const nav = useNavigate();
  const c = p.collections.find((x) => x.id === sp.get('c'));
  const [qs, setQs] = useState<Question[] | null>(null);
  useEffect(() => {
    if (c) resolveMany(c.questionIds, p.custom).then(setQs);
  }, [c, p.custom]);
  if (!c) return <p className="p-10">Set not found.</p>;
  const answers = mode === 'answers';
  return (
    <div className="max-w-3xl mx-auto p-8 bg-white text-black min-h-screen">
      <div className="no-print flex gap-2 mb-6">
        <Button variant="outline" onClick={() => nav('/teacher')}>
          <ArrowLeft size={16} /> Back
        </Button>
        <Button onClick={() => window.print()} data-testid="print">
          <Printer size={16} /> Print / Save as PDF
        </Button>
        <span className="text-sm text-gray-500 self-center">Choose “Save as PDF” in the print dialog.</span>
      </div>
      <h1 className="text-2xl font-extrabold">{c.name}</h1>
      <p className="text-sm text-gray-500 mb-6">
        English Lab · {answers ? 'Answer key' : 'Worksheet'} · Name: ____________________ Date: ___________
      </p>
      {!qs ? (
        <p>Loading…</p>
      ) : (
        <ol className="space-y-5">
          {qs.map((q, k) => (
            <li key={q.id} className="print-break">
              <div className="text-xs uppercase tracking-wide text-gray-500">
                {k + 1}. {q.instruction}
              </div>
              {answers ? (
                <div className="mt-1">
                  <b>{expectedText(q)}</b>
                  {correctSentence(q) && <div>{correctSentence(q)}</div>}
                  <div className="text-sm text-gray-600">{q.explanation}</div>
                </div>
              ) : (
                <div className="mt-1">
                  <Body q={q} />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
