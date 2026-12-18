import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useStore } from './store/useStore';
import Dashboard from './pages/Dashboard';

const Grammar = lazy(() => import('./pages/Grammar'));
const GrammarTopic = lazy(() => import('./pages/GrammarTopic'));
const Vocabulary = lazy(() => import('./pages/Vocabulary'));
const VocabTopic = lazy(() => import('./pages/VocabTopic'));
const Mixed = lazy(() => import('./pages/Mixed'));
const Quick = lazy(() => import('./pages/Quick'));
const Custom = lazy(() => import('./pages/Custom'));
const Mistakes = lazy(() => import('./pages/Mistakes'));
const Tests = lazy(() => import('./pages/Tests'));
const Progress = lazy(() => import('./pages/Progress'));
const Saved = lazy(() => import('./pages/Saved'));
const Teacher = lazy(() => import('./pages/Teacher'));
const PrintView = lazy(() => import('./pages/PrintView'));
const Shared = lazy(() => import('./pages/Shared'));
const AIGen = lazy(() => import('./pages/AIGenerator'));
const Settings = lazy(() => import('./pages/Settings'));
const Search = lazy(() => import('./pages/Search'));
const Session = lazy(() => import('./pages/Session'));

function Loading() {
  return (
    <div className="flex items-center justify-center py-24" aria-busy="true">
      <div className="w-8 h-8 rounded-full border-[3px] border-primary/20 border-t-primary animate-spin" />
    </div>
  );
}

export default function App() {
  const hydrated = useStore((s) => s.hydrated);
  if (!hydrated) return <Loading />;
  return (
    <HashRouter>
      <Layout>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/grammar" element={<Grammar />} />
            <Route path="/grammar/:id" element={<GrammarTopic />} />
            <Route path="/vocabulary" element={<Vocabulary />} />
            <Route path="/vocabulary/:id" element={<VocabTopic />} />
            <Route path="/mixed" element={<Mixed />} />
            <Route path="/quick" element={<Quick />} />
            <Route path="/custom" element={<Custom />} />
            <Route path="/mistakes" element={<Mistakes />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/teacher" element={<Teacher />} />
            <Route path="/print/:mode" element={<PrintView />} />
            <Route path="/shared" element={<Shared />} />
            <Route path="/ai" element={<AIGen />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/search" element={<Search />} />
            <Route path="/session" element={<Session />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  );
}
