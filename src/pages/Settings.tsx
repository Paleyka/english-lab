import { useRef, useState } from 'react';
import { Download, Upload, Trash2, UserPlus, Check } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, Toggle } from '../components/ui';
import { useProfile, useStore, type Profile } from '../store/useStore';
import { index } from '../lib/content';

export default function Settings() {
  const p = useProfile();
  const profiles = useStore((s) => s.profiles);
  const set = useStore((s) => s.setSettings);
  const { switchProfile, addProfile, renameProfile, deleteProfile, importProfile } = useStore.getState();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [newName, setNewName] = useState('');
  const s = p.settings;

  const exportProfile = () => {
    const blob = new Blob([JSON.stringify({ app: 'english-lab', version: 1, profile: p }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `english-lab-${p.name.replace(/\W+/g, '-').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Settings" />
      <Card className="p-5 space-y-4">
        <h3 className="font-bold">Appearance & learning</h3>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm w-32">Theme</span>
          <Segmented value={s.theme} onChange={(v) => set({ theme: v })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm w-32">Text size</span>
          <Segmented value={s.fontScale} onChange={(v) => set({ fontScale: v })} options={[{ value: 0.9, label: 'S' }, { value: 1, label: 'M' }, { value: 1.12, label: 'L' }, { value: 1.25, label: 'XL' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm w-32">Daily goal</span>
          <Segmented value={s.dailyGoal} onChange={(v) => set({ dailyGoal: v })} options={[10, 20, 30, 50, 100].map((n) => ({ value: n, label: `${n}` }))} />
          <span className="text-xs text-mute">answers per day</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm w-32">Pronunciation</span>
          <Segmented value={s.variety} onChange={(v) => set({ variety: v })} options={[{ value: 'BrE', label: 'British' }, { value: 'AmE', label: 'American' }]} />
        </div>
        <Toggle checked={s.showRu} onChange={(v) => set({ showRu: v })} label="Show Russian translations in vocabulary" />
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="font-bold">Student profiles</h3>
        <p className="text-sm text-mute">Each profile has its own progress, mistakes and saved sets. Everything is stored locally in this browser (IndexedDB) — no registration needed.</p>
        <ul className="divide-y divide-line">
          {Object.values(profiles).map((x: Profile) => (
            <li key={x.id} className="py-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
              <input className="input py-1.5 flex-1 min-w-0 basis-40" defaultValue={x.name} onBlur={(e) => e.target.value.trim() && renameProfile(x.id, e.target.value.trim())} aria-label="Profile name" />
              <span className="text-xs text-mute">{Object.values(x.days).reduce((n, d) => n + d.answered, 0)} answers</span>
              {x.id === p.id ? (
                <span className="text-xs font-bold text-good flex items-center gap-1">
                  <Check size={14} /> active
                </span>
              ) : (
                <Button size="sm" variant="outline" onClick={() => switchProfile(x.id)}>
                  Switch
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => window.confirm(`Delete profile “${x.name}” and all its progress?`) && deleteProfile(x.id)} aria-label="Delete profile">
                <Trash2 size={14} />
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input className="input flex-1" placeholder="New student name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Button
            disabled={!newName.trim()}
            onClick={() => {
              addProfile(newName.trim());
              setNewName('');
            }}
          >
            <UserPlus size={16} /> Add
          </Button>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="font-bold">Backup</h3>
        <p className="text-sm text-mute">Export the active profile to a file and import it on another device or browser.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportProfile} data-testid="export">
            <Download size={16} /> Export progress
          </Button>
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload size={16} /> Import progress
          </Button>
          <input
            ref={file}
            type="file"
            accept=".json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const data = JSON.parse(await f.text());
                if (data.app !== 'english-lab' || !data.profile?.id) throw new Error('Not an English Lab backup');
                importProfile(data.profile);
                setMsg(`Imported profile “${data.profile.name}”.`);
              } catch (err) {
                setMsg(`Import failed: ${(err as Error).message}`);
              }
              e.target.value = '';
            }}
          />
        </div>
        {msg && <p className="text-sm">{msg}</p>}
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="font-bold">AI generator endpoint (optional)</h3>
        <p className="text-sm text-mute">URL of your own server running <code>server/ai-server.mjs</code>. The API key stays on that server; this app never stores it.</p>
        <input className="input w-full" placeholder="https://example.com/english-lab-ai/generate" defaultValue={s.aiEndpoint} onBlur={(e) => set({ aiEndpoint: e.target.value.trim() })} />
      </Card>

      <Card className="p-5 text-sm text-mute">
        Content version {index.version.slice(0, 10)} · {index.totals.grammarSubtopics} grammar subtopics · {index.totals.vocabTopics} vocabulary topics · {index.totals.words} words. Works offline after the first visit (install it from the browser menu: “Install app” / “Add to Home Screen”).
      </Card>
    </div>
  );
}
