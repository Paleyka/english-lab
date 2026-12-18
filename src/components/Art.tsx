import { hashString } from '../lib/random';
import {
  Clock3, History, Rocket, Scale, GitBranch, Repeat2, Quote, Infinity as Inf, Shapes, Sparkles, MapPin, Link2, Workflow, HelpCircle, Crown,
  Home, Users, Briefcase, LineChart, Globe2, Cpu, Brain, Leaf, Clapperboard, Puzzle, Combine, ArrowLeftRight, Hammer, MessageSquareQuote, Handshake, BookOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const CAT_ICONS: Record<string, LucideIcon> = {
  present: Clock3, past: History, future: Rocket, modals: Scale, conditionals: GitBranch, passive: Repeat2, reported: Quote, gerunds: Inf, articles: Shapes,
  adjectives: Sparkles, prepositions: MapPin, relative: Link2, linking: Workflow, questions: HelpCircle, advanced: Crown,
  everyday: Home, people: Users, work: Briefcase, business: LineChart, society: Globe2, tech: Cpu, psychology: Brain, nature: Leaf, culture: Clapperboard,
  phrasal: Puzzle, collocations: Combine, confused: ArrowLeftRight, formation: Hammer, idioms: MessageSquareQuote, functional: Handshake,
};

/** Generated abstract illustration for a category: layered shapes + icon. */
export function CategoryArt({ id, color, size = 76, className }: { id: string; color: string; size?: number; className?: string }) {
  const h = hashString(id);
  const Icon = CAT_ICONS[id] || BookOpen;
  const r1 = 18 + (h % 14);
  const x2 = 20 + ((h >> 4) % 50);
  const y2 = 15 + ((h >> 8) % 50);
  const rot = (h >> 12) % 90;
  const gid = `g-${id}`;
  return (
    <div className={className} style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.95" />
            <stop offset="1" stopColor={color} stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" rx="24" fill={color} opacity="0.1" />
        <circle cx={x2 + 20} cy={y2 + 25} r={r1} fill={`url(#${gid})`} opacity="0.35" />
        <rect x={60 - (h % 20)} y={8 + ((h >> 3) % 20)} width="34" height="34" rx="9" fill={color} opacity="0.18" transform={`rotate(${rot} 70 30)`} />
        <path d={`M8 ${70 + (h % 15)} Q 50 ${40 + ((h >> 5) % 30)} 92 ${78 - ((h >> 7) % 12)}`} stroke={color} strokeWidth="2.5" fill="none" opacity="0.35" strokeLinecap="round" />
      </svg>
      <Icon size={size * 0.36} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', color }} strokeWidth={2.2} />
    </div>
  );
}
