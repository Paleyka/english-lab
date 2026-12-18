import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCw } from 'lucide-react';
import type { Word } from '../../types';
import { loadTopic } from '../../lib/content';
import { WordDetails, SpeakButton } from '../../components/WordCard';
import { Button } from '../../components/ui';
import type { MechProps } from './common';

export function Flashcard({ q, onChange, disabled, onSubmit }: MechProps<string>) {
  const [w, setW] = useState<Word | null>(null);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    setFlipped(false);
    loadTopic(q.topicId).then((c) => setW(c.words?.find((x) => x.id === q.wordId) || null));
  }, [q.id, q.topicId, q.wordId]);
  const answer = (v: 'know' | 'again') => {
    onChange(v);
    setTimeout(() => onSubmit?.(), 0);
  };
  return (
    <div className="space-y-4">
      <div className="[perspective:1200px]">
        <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.45 }} className="relative min-h-72 [transform-style:preserve-3d] cursor-pointer" onClick={() => setFlipped((f) => !f)} data-testid="flashcard">
          <div className="absolute inset-0 card flex flex-col items-center justify-center gap-3 p-6 [backface-visibility:hidden] bg-gradient-to-br from-vocab/[0.06] to-primary/[0.06]">
            <div className="text-3xl sm:text-4xl font-extrabold font-display text-center">{q.question}</div>
            {w?.ipa && <div className="font-mono text-mute">/{w.ipa}/</div>}
            <SpeakButton text={q.question} />
            <div className="text-xs text-mute flex items-center gap-1 mt-4">
              <RotateCw size={12} /> Tap to flip
            </div>
          </div>
          <div className="absolute inset-0 card p-6 overflow-auto [backface-visibility:hidden] [transform:rotateY(180deg)]">{w ? <WordDetails w={w} compact /> : <p>{q.explanation}</p>}</div>
        </motion.div>
      </div>
      {flipped && (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" disabled={disabled} onClick={() => answer('again')} data-testid="fc-again">
            Still learning
          </Button>
          <Button variant="good" disabled={disabled} onClick={() => answer('know')} data-testid="fc-know">
            I knew it
          </Button>
        </div>
      )}
    </div>
  );
}
