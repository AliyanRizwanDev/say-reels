import { Wordmark } from './components/Wordmark.tsx';
import { Studio } from './pages/Studio.tsx';
import { Pricing } from './pages/Pricing.tsx';
import { Landing } from './pages/Landing.tsx';
import { recheck } from './lib/licence.ts';
import { adminAvailable, setAdmin, useAdmin } from './lib/admin.ts';
import { lazy, Suspense, useEffect } from 'react';

// the editor carries the renderer and speech code; the landing page does not need it
const Editor = lazy(() => import('./pages/Editor.tsx').then((m) => ({ default: m.Editor })));
import { useRoute } from './lib/route.ts';
import './styles/app.css';
import './styles/editor.css';
import './styles/pricing.css';
import './styles/landing.css';

export function App() {
  const route = useRoute();
  useEffect(() => void recheck(), []);
  const admin = useAdmin();
  return (
    <div className="shell">
      <header className="topbar">
        <a href="#/" className="topbar-home" aria-label="Say Reels home">
          <Wordmark />
        </a>
        <nav>
          {adminAvailable && (
            <div className="segmented mode-toggle" role="radiogroup" aria-label="Mode, only on this computer" title="Only shown when running locally. Admin has everything Pro has.">
              <button type="button" role="radio" aria-checked={!admin} onClick={() => setAdmin(false)}>
                Viewer
              </button>
              <button type="button" role="radio" aria-checked={admin} onClick={() => setAdmin(true)}>
                Admin
              </button>
            </div>
          )}
          <a href="#/pricing" aria-current={route.page === 'pricing' ? 'page' : undefined}>
            Pricing
          </a>
          <a href="#/studio" aria-current={route.page === 'studio' ? 'page' : undefined}>
            Your reels
          </a>
          {route.page === 'landing' && (
            <a className="btn btn-primary" href="#/studio">
              Make a reel
            </a>
          )}
        </nav>
      </header>
      <main>
        {route.page === 'reel' && (
          <Suspense fallback={<p className="page muted">Opening the editor</p>}>
            <Editor key={route.id} id={route.id} />
          </Suspense>
        )}
        {route.page === 'pricing' && <Pricing />}
        {route.page === 'studio' && <Studio />}
        {route.page === 'landing' && <Landing />}
      </main>
    </div>
  );
}
