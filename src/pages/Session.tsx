import { useNavigate } from 'react-router-dom';
import { useSession } from '../lib/sessions';
import { Runner } from '../engine/Runner';
import { Button, Empty } from '../components/ui';

export default function Session() {
  const active = useSession((s) => s.active);
  const clear = useSession((s) => s.clear);
  const nav = useNavigate();
  if (!active)
    return (
      <div className="max-w-lg mx-auto pt-20">
        <Empty title="No active session" text="Choose a topic or a practice mode to start." action={<Button onClick={() => nav('/')}>Go to dashboard</Button>} />
      </div>
    );
  return (
    <Runner
      key={active.startedAt}
      session={active}
      onExit={() => {
        const to = active.config.returnTo || '/';
        clear();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
        nav(to);
      }}
    />
  );
}
