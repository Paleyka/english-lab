import { useState } from 'react';
import { motion } from 'framer-motion';

// Interactive timelines for tenses. Each preset draws events on a Past — Now — Future axis.
type Mark = { kind: 'point' | 'range' | 'wave' | 'dots' | 'arrow'; from: number; to?: number; label: string; color?: string };
interface Preset {
  title: string;
  marks: Mark[];
  note: string;
}

const NOW = 50;
export const TIMELINES: Record<string, Preset> = {
  repeated: { title: 'Present Simple', marks: [{ kind: 'dots', from: 8, to: 92, label: 'every day — habits & facts' }], note: 'Repeated actions and facts that are true in the past, now and future.' },
  'progress-now': { title: 'Present Continuous', marks: [{ kind: 'range', from: 40, to: 60, label: 'in progress now' }], note: 'The action has started and has not finished: it is in progress around now.' },
  'simple-vs-continuous': { title: 'Simple vs Continuous', marks: [{ kind: 'dots', from: 8, to: 92, label: 'routine (simple)' }, { kind: 'range', from: 42, to: 58, label: 'today only (continuous)', color: '#0eaa83' }], note: 'A routine covers the whole line; a temporary action only a short section around now.' },
  'past-to-now': { title: 'Present Perfect', marks: [{ kind: 'arrow', from: 18, to: NOW, label: 'started in the past → still true / result now' }, { kind: 'point', from: 30, label: 'experience (time not important)', color: '#f59e42' }], note: 'The past is connected to the present: a result, an experience, or a situation that continues.' },
  ppc: { title: 'Present Perfect Continuous', marks: [{ kind: 'wave', from: 18, to: NOW, label: 'activity for a period up to now' }], note: 'Focus on the activity and its duration up to now (it may just have stopped).' },
  'pp-vs-ps': { title: 'Present Perfect vs Past Simple', marks: [{ kind: 'point', from: 22, label: 'yesterday / in 2019 (Past Simple)', color: '#f59e42' }, { kind: 'arrow', from: 32, to: NOW, label: 'up to now (Present Perfect)' }], note: 'Finished time → Past Simple. Time connected to now → Present Perfect.' },
  'past-point': { title: 'Past Simple', marks: [{ kind: 'point', from: 25, label: 'finished action at a specific time' }], note: 'A completed action at a definite time in the past.' },
  'past-progress': { title: 'Past Continuous', marks: [{ kind: 'range', from: 15, to: 35, label: 'in progress' }, { kind: 'point', from: 26, label: 'interruption (Past Simple)', color: '#e85d75' }], note: 'A longer action in progress at a moment in the past, often interrupted by a short action.' },
  'past-perfect': { title: 'Past Perfect', marks: [{ kind: 'point', from: 15, label: 'earlier action (had done)', color: '#e85d75' }, { kind: 'point', from: 32, label: 'later past action' }], note: 'The “past of the past”: an action completed before another past moment.' },
  'past-perfect-continuous': { title: 'Past Perfect Continuous', marks: [{ kind: 'wave', from: 10, to: 32, label: 'had been doing' }, { kind: 'point', from: 32, label: 'past moment', color: '#e85d75' }], note: 'An activity continuing up to a moment in the past.' },
  'used-to': { title: 'Used to / Would', marks: [{ kind: 'dots', from: 8, to: 36, label: 'past habit — not any more' }], note: 'Repeated past habits or states that are no longer true.' },
  will: { title: 'Will', marks: [{ kind: 'point', from: 75, label: 'prediction / decision about the future' }], note: 'Predictions based on opinion, instant decisions, promises and offers.' },
  'going-to': { title: 'Be going to', marks: [{ kind: 'arrow', from: NOW, to: 72, label: 'present evidence / plan → future' }], note: 'Plans already decided, and predictions based on what we can see now.' },
  'future-continuous': { title: 'Future Continuous', marks: [{ kind: 'range', from: 66, to: 82, label: 'in progress at a future time' }, { kind: 'point', from: 74, label: 'this time tomorrow', color: '#f59e42' }], note: 'An action that will be in progress at a particular moment in the future.' },
  'future-perfect': { title: 'Future Perfect', marks: [{ kind: 'point', from: 68, label: 'will have done' }, { kind: 'point', from: 84, label: 'deadline (by …)', color: '#e85d75' }], note: 'An action that will be complete before a point in the future.' },
  'future-perfect-continuous': { title: 'Future Perfect Continuous', marks: [{ kind: 'wave', from: 30, to: 82, label: 'duration up to a future point' }, { kind: 'point', from: 82, label: 'by then', color: '#e85d75' }], note: 'How long an activity will have been going on at a future moment.' },
  'future-in-past': { title: 'Future in the Past', marks: [{ kind: 'point', from: 18, label: 'then (past viewpoint)' }, { kind: 'arrow', from: 18, to: 36, label: 'was going to / would', color: '#f59e42' }], note: 'Talking about the future from a point of view in the past.' },
};

export function Timeline({ preset }: { preset: string }) {
  const p = TIMELINES[preset];
  const [active, setActive] = useState<number | null>(null);
  if (!p) return null;
  const x = (v: number) => 20 + (v / 100) * 560;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-bold uppercase tracking-wide text-mute">Timeline · {p.title}</div>
        <div className="text-xs text-mute">Tap a marker</div>
      </div>
      <svg viewBox="0 0 600 150" className="w-full h-auto" role="img" aria-label={`Timeline: ${p.note}`}>
        <defs>
          <marker id="tl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
          </marker>
        </defs>
        <line x1="20" y1="95" x2="580" y2="95" stroke="var(--c-line)" strokeWidth="3" strokeLinecap="round" />
        <line x1={x(NOW)} y1="70" x2={x(NOW)} y2="120" stroke="#e85d75" strokeWidth="2" strokeDasharray="4 4" />
        <text x={x(NOW)} y="140" textAnchor="middle" fontSize="13" fontWeight="700" fill="#e85d75">NOW</text>
        <text x="24" y="140" fontSize="12" fill="var(--c-mute)" fontWeight="600">PAST</text>
        <text x="576" y="140" fontSize="12" fill="var(--c-mute)" fontWeight="600" textAnchor="end">FUTURE</text>
        {p.marks.map((m, k) => {
          const c = m.color || '#635bff';
          const on = active === null || active === k;
          const common = { style: { cursor: 'pointer', opacity: on ? 1 : 0.25 }, onClick: () => setActive(active === k ? null : k) };
          if (m.kind === 'point')
            return (
              <g key={k} {...common}>
                <motion.circle cx={x(m.from)} cy={95} r={9} fill={c} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + k * 0.2, type: 'spring' }} />
                <circle cx={x(m.from)} cy={95} r={16} fill={c} opacity="0.15" />
              </g>
            );
          if (m.kind === 'dots') {
            const xs = Array.from({ length: 9 }, (_, i) => m.from + (i * ((m.to ?? m.from) - m.from)) / 8);
            return (
              <g key={k} {...common}>
                {xs.map((v, i) => (
                  <motion.rect key={i} x={x(v) - 6} y={83} width={12} height={24} rx={4} fill={c} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }} />
                ))}
              </g>
            );
          }
          if (m.kind === 'range')
            return (
              <motion.rect key={k} {...common} x={x(m.from)} y={80} height={30} rx={10} fill={c} fillOpacity={0.3} stroke={c} strokeWidth={2} initial={{ width: 0 }} animate={{ width: x(m.to!) - x(m.from) }} transition={{ duration: 0.8, delay: k * 0.2 }} />
            );
          if (m.kind === 'wave') {
            const pts: string[] = [];
            for (let v = m.from; v <= m.to!; v += 1) pts.push(`${x(v)},${95 + Math.sin(v * 0.9) * 9}`);
            return <motion.polyline key={k} {...common} points={pts.join(' ')} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />;
          }
          return (
            <g key={k} {...common} color={c}>
              <motion.line x1={x(m.from)} y1={95} x2={x(m.to!)} y2={95} stroke={c} strokeWidth={5} strokeLinecap="round" markerEnd="url(#tl-arrow)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
              <circle cx={x(m.from)} cy={95} r={7} fill={c} />
            </g>
          );
        })}
        {p.marks.map((m, k) => {
          const mid = m.to !== undefined ? (m.from + m.to) / 2 : m.from;
          return (
            <text key={'t' + k} x={Math.min(560, Math.max(40, x(mid)))} y={k % 2 ? 62 : 44} textAnchor="middle" fontSize="13" fontWeight="600" fill={m.color || '#635bff'} style={{ opacity: active === null || active === k ? 1 : 0.25 }}>
              {m.label}
            </text>
          );
        })}
      </svg>
      <p className="text-sm text-mute mt-1">{active === null ? p.note : p.marks[active].label}</p>
    </div>
  );
}
