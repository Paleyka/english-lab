import { useMemo, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Target, Clock, BookOpen, Zap, Trophy, Flame, Timer, Lightbulb } from 'lucide-react';
import { PageHeader, Card, Stat, ProgressBar, Segmented, Empty } from '../components/ui';
import { useProfile, streakDays } from '../store/useStore';
import { totals, topicStats, grammarProgress, vocabProgress, STATUS_COLOR } from '../lib/stats';
import { index, topicMeta } from '../lib/content';
import { todayKey } from '../lib/random';
import { TYPE_LABEL } from '../lib/variants';
import { STATUS_ORDER } from '../lib/srs';
import type { ExerciseType } from '../types';

const tip = { contentStyle: { background: 'var(--c-card)', border: '1px solid var(--c-line)', borderRadius: 12, fontSize: 13, color: 'var(--c-ink)' } };

function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export default function Progress() {
  const p = useProfile();
  const [range, setRange] = useState(30);
  const t = totals(p);
  const gp = grammarProgress(p);
  const vp = vocabProgress(p, index.totals.words);
  const ts = useMemo(() => topicStats(p), [p]);

  const daily = useMemo(() => {
    const out = [];
    for (let k = range - 1; k >= 0; k--) {
      const d = new Date();
      d.setDate(d.getDate() - k);
      const key = todayKey(d);
      const day = p.days[key];
      out.push({ date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), answered: day?.answered || 0, accuracy: day?.answered ? Math.round((day.correct / day.answered) * 100) : null });
    }
    return out;
  }, [p.days, range]);

  const calendar = useMemo(() => {
    const cells = [];
    const start = new Date();
    start.setDate(start.getDate() - 7 * 17 - start.getDay());
    for (let k = 0; k < 7 * 18; k++) {
      const d = new Date(start);
      d.setDate(start.getDate() + k);
      if (d > new Date()) break;
      cells.push({ key: todayKey(d), n: p.days[todayKey(d)]?.answered || 0, d });
    }
    return cells;
  }, [p.days]);

  const byTopic = Array.from(ts.values())
    .map((s) => ({ ...s, meta: topicMeta(s.topicId), acc: s.c / s.a }))
    .filter((s) => s.meta)
    .sort((a, b) => b.a - a.a);
  const strengths = byTopic.filter((s) => s.a >= 5).sort((a, b) => b.acc - a.acc).slice(0, 5);
  const weaknesses = byTopic.filter((s) => s.a >= 5).sort((a, b) => a.acc - b.acc).slice(0, 5);

  const typeAcc = useMemo(() => {
    const m = new Map<string, { a: number; c: number }>();
    for (const a of p.attempts) {
      const s = m.get(a.type) || { a: 0, c: 0 };
      s.a++;
      if (a.correct) s.c++;
      m.set(a.type, s);
    }
    return Array.from(m.entries()).map(([type, s]) => ({ type: TYPE_LABEL[type as ExerciseType] || type, acc: Math.round((s.c / s.a) * 100), n: s.a }));
  }, [p.attempts]);

  const frequent = useMemo(() => Object.values(p.mistakes).sort((a, b) => b.count - a.count).slice(0, 8), [p.mistakes]);
  const statusData = STATUS_ORDER.map((s) => ({ name: s, value: gp.counts[s] })).filter((x) => x.value > 0);
  const vocabStatus = STATUS_ORDER.filter((s) => s !== 'New').map((s) => ({ name: s, value: vp.counts[s] })).filter((x) => x.value > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Progress" subtitle={`All statistics are calculated from ${p.name}'s real answers on this device.`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Questions answered" value={t.answered.toLocaleString('en')} sub={`${p.sessions.length} sessions`} />
        <Stat label="Accuracy" value={`${Math.round(t.acc * 100)}%`} sub={`${t.first} first try · ${t.afterHelp} after retry/hint`} color="#19b77a" />
        <Stat label="Words learned" value={vp.learned} sub={`${vp.seen} practised of ${index.totals.words}`} color="#0eaa83" />
        <Stat label="Time on platform" value={fmtTime(t.seconds)} sub={`avg answer ${t.avgMs ? (t.avgMs / 1000).toFixed(1) + ' s' : '—'}`} />
      </div>

      {t.answered === 0 ? (
        <Card>
          <Empty icon={<Target />} title="No data yet" text="Complete a few exercises and your charts will appear here." />
        </Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h3 className="font-bold">Questions per day</h3>
              <Segmented value={range} onChange={setRange} options={[7, 30, 90].map((n) => ({ value: n, label: `${n} days` }))} />
            </div>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={daily} margin={{ left: -20, right: 8 }}>
                  <defs>
                    <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#635bff" stopOpacity={0.3} />
                      <stop offset="1" stopColor="#635bff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--c-line)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--c-mute)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--c-mute)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...tip} />
                  <Area type="monotone" dataKey="answered" name="Answered" stroke="#635bff" strokeWidth={2} fill="url(#ga)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <h3 className="font-bold mt-6 mb-2">Accuracy per day (%)</h3>
            <div className="h-40">
              <ResponsiveContainer>
                <AreaChart data={daily} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid stroke="var(--c-line)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--c-mute)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--c-mute)' }} tickLine={false} axisLine={false} />
                  <Tooltip {...tip} />
                  <Area type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#19b77a" strokeWidth={2} fill="#19b77a" fillOpacity={0.08} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-5 lg:col-span-2">
              <h3 className="font-bold mb-3">Activity calendar</h3>
              <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto scrollbar-thin pb-1" role="img" aria-label="Activity calendar of the last 18 weeks">
                {calendar.map((c) => (
                  <div key={c.key} title={`${c.d.toLocaleDateString('en-GB')}: ${c.n} answers`} className="w-3.5 h-3.5 rounded-[4px]" style={{ background: c.n === 0 ? 'var(--c-soft)' : `color-mix(in srgb, #635bff ${Math.min(100, 25 + c.n * 3)}%, var(--c-soft))` }} />
                ))}
              </div>
              <div className="flex items-center gap-4 text-xs text-mute mt-3">
                <span className="flex items-center gap-1">
                  <Flame size={13} className="text-tests" /> Current streak: <b className="text-ink">{streakDays(p.days)} days</b>
                </span>
                <span>Longest: {p.records.longestDayStreak} days</span>
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <Trophy size={16} className="text-tests" /> Records
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between">
                  <span className="flex items-center gap-2"><Zap size={14} /> Best answer streak</span>
                  <b>{p.records.bestStreak}</b>
                </li>
                <li className="flex justify-between">
                  <span className="flex items-center gap-2"><Flame size={14} /> Survival record</span>
                  <b>{p.records.survival}</b>
                </li>
                {[60, 90, 180].map((s) => (
                  <li key={s} className="flex justify-between">
                    <span className="flex items-center gap-2"><Timer size={14} /> Timed {s}s</span>
                    <b>{p.records.timed[s] || 0}</b>
                  </li>
                ))}
                <li className="flex justify-between">
                  <span className="flex items-center gap-2"><Clock size={14} /> Average answer time</span>
                  <b>{t.avgMs ? (t.avgMs / 1000).toFixed(1) + ' s' : '—'}</b>
                </li>
                <li className="flex justify-between">
                  <span className="flex items-center gap-2"><Lightbulb size={14} /> Correct after hint/retry</span>
                  <b>{t.afterHelp}</b>
                </li>
              </ul>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-bold mb-1 flex items-center gap-2">
                <BookOpen size={16} className="text-grammar" /> Grammar subtopics by status
              </h3>
              <p className="text-xs text-mute mb-2">{gp.started} of {gp.total} subtopics started.</p>
              <div className="flex items-center gap-4">
                <div className="w-40 h-40 flex-none">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={statusData} dataKey="value" innerRadius={45} outerRadius={70} paddingAngle={2} stroke="var(--c-card)" strokeWidth={2}>
                        {statusData.map((d) => (
                          <Cell key={d.name} fill={STATUS_COLOR[d.name as keyof typeof STATUS_COLOR]} />
                        ))}
                      </Pie>
                      <Tooltip {...tip} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="text-sm space-y-1.5 flex-1">
                  {STATUS_ORDER.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />
                      <span className="flex-1">{s}</span>
                      <b>{gp.counts[s]}</b>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-bold mb-1">Vocabulary by status</h3>
              <p className="text-xs text-mute mb-3">Words you have practised at least once.</p>
              {vocabStatus.length === 0 ? (
                <p className="text-sm text-mute">No vocabulary practised yet.</p>
              ) : (
                <ul className="space-y-3">
                  {vocabStatus.map((s) => (
                    <li key={s.name}>
                      <div className="flex justify-between text-sm">
                        <span>{s.name}</span>
                        <b>{s.value}</b>
                      </div>
                      <ProgressBar value={s.value / Math.max(1, vp.seen)} color={STATUS_COLOR[s.name as keyof typeof STATUS_COLOR]} height={6} className="mt-1" />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-bold mb-3">Strengths</h3>
              {strengths.length === 0 ? <p className="text-sm text-mute">Answer at least 5 questions in a topic.</p> : <TopicBars rows={strengths} color="#19b77a" />}
            </Card>
            <Card className="p-5">
              <h3 className="font-bold mb-3">Areas to improve</h3>
              {weaknesses.length === 0 ? <p className="text-sm text-mute">Answer at least 5 questions in a topic.</p> : <TopicBars rows={weaknesses} color="#e85d75" />}
            </Card>
          </div>

          <Card className="p-5">
            <h3 className="font-bold mb-3">Accuracy by exercise type (%)</h3>
            <div style={{ height: Math.max(160, typeAcc.length * 30) }}>
              <ResponsiveContainer>
                <BarChart data={typeAcc} layout="vertical" margin={{ left: 40, right: 16 }}>
                  <CartesianGrid stroke="var(--c-line)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--c-mute)' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="type" width={150} tick={{ fontSize: 12, fill: 'var(--c-ink)' }} axisLine={false} tickLine={false} />
                  <Tooltip {...tip} formatter={(v, _n, item) => [`${v}% (${(item.payload as { n: number }).n} answers)`, 'Accuracy']} />
                  <Bar dataKey="acc" fill="#635bff" radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-bold mb-3">Progress by topic</h3>
              <div className="max-h-80 overflow-auto scrollbar-thin space-y-2.5 pr-2">
                {byTopic.map((s) => (
                  <div key={s.topicId}>
                    <div className="flex justify-between text-sm">
                      <span>{s.meta!.title}</span>
                      <span className="text-mute">
                        {s.c}/{s.a} · {Math.round(s.acc * 100)}%
                      </span>
                    </div>
                    <ProgressBar value={s.acc} color={s.meta!.cat === 'grammar' ? '#635bff' : '#0eaa83'} height={5} className="mt-1" />
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-bold mb-3">Most frequent mistakes</h3>
              {frequent.length === 0 ? (
                <p className="text-sm text-mute">No open mistakes.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {frequent.map((m) => (
                    <li key={m.qid} className="flex justify-between gap-3">
                      <span className="truncate">
                        {topicMeta(m.topicId)?.title}
                        {m.given ? <span className="text-mute"> — “{m.given}”</span> : null}
                      </span>
                      <b className="text-bad">×{m.count}</b>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function TopicBars({ rows, color }: { rows: { topicId: string; acc: number; a: number; meta?: { title: string } }[]; color: string }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.topicId}>
          <div className="flex justify-between text-sm">
            <span>{r.meta?.title}</span>
            <span className="text-mute">
              {Math.round(r.acc * 100)}% · {r.a}
            </span>
          </div>
          <ProgressBar value={r.acc} color={color} height={6} className="mt-1" />
        </li>
      ))}
    </ul>
  );
}
