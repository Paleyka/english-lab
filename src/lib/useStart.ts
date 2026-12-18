import { useNavigate } from 'react-router-dom';
import type { Question } from '../types';
import { useSession, defaultConfig, type SessionConfig } from './sessions';

export function useStart() {
  const start = useSession((s) => s.start);
  const nav = useNavigate();
  return (config: Partial<SessionConfig>, questions: Question[]) => {
    if (!questions.length) {
      window.alert('There are no questions for this selection yet. Try different settings.');
      return;
    }
    start({ config: defaultConfig({ returnTo: window.location.hash.slice(1) || '/', ...config }), questions, startedAt: Date.now() });
    nav('/session');
  };
}
