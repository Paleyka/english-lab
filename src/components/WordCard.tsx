import { Volume2 } from 'lucide-react';
import type { Word } from '../types';
import { LevelBadge, cx } from './ui';
import { speak, canSpeak } from '../lib/speech';
import { useProfile } from '../store/useStore';

export function Example({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('*') ? (
          <b key={i} className="text-vocab font-semibold">
            {p.slice(1, -1)}
          </b>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function SpeakButton({ text, size = 16, className }: { text: string; size?: number; className?: string }) {
  const p = useProfile();
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      aria-label={`Listen: ${text}`}
      onClick={(e) => {
        e.stopPropagation();
        speak(text, p.settings.variety);
      }}
      className={cx('focus-ring inline-flex items-center justify-center w-8 h-8 rounded-full bg-vocab/10 text-vocab hover:bg-vocab hover:text-white transition', className)}
    >
      <Volume2 size={size} />
    </button>
  );
}

export function WordDetails({ w, compact }: { w: Word; compact?: boolean }) {
  const p = useProfile();
  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xl font-extrabold font-display">{w.word}</span>
        <SpeakButton text={w.word} />
        {w.ipa && <span className="text-mute font-mono text-sm">/{w.ipa}/</span>}
        <span className="chip bg-soft text-mute italic">{w.pos}</span>
        <LevelBadge level={w.level} />
        {w.formality !== 'neutral' && <span className="chip bg-tests/15 text-tests">{w.formality}</span>}
      </div>
      <p className="text-[0.98rem]">{w.def}</p>
      {p.settings.showRu && w.ru && <p className="text-sm text-mute">🇷🇺 {w.ru}</p>}
      <ul className="space-y-1 text-[0.95rem]">
        {w.examples.map((e, i) => (
          <li key={i} className="pl-3 border-l-2 border-vocab/40">
            <Example text={e} />
          </li>
        ))}
      </ul>
      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          {w.collocations.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase text-mute mb-1">Collocations</div>
              {w.collocations.join(' · ')}
            </div>
          )}
          {w.synonyms.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase text-mute mb-1">Synonyms</div>
              {w.synonyms.join(', ')}
            </div>
          )}
          {w.antonyms.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase text-mute mb-1">Antonyms</div>
              {w.antonyms.join(', ')}
            </div>
          )}
        </div>
      )}
      {!compact && w.mistake && (
        <div className="text-sm rounded-xl bg-bad/[0.07] p-3">
          <span className="font-bold text-bad">Typical mistake: </span>
          {w.mistake}
        </div>
      )}
    </div>
  );
}
