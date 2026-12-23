import { Wordmark } from './components/Wordmark.tsx';
import { Editor } from './pages/Editor.tsx';
import { Studio } from './pages/Studio.tsx';
import { Pricing } from './pages/Pricing.tsx';
import { recheck } from './lib/licence.ts';
import { useEffect } from 'react';
import { useRoute } from './lib/route.ts';
import './styles/app.css';
import './styles/editor.css';
import './styles/pricing.css';

export function App() {
  const route = useRoute();
  useEffect(() => void recheck(), []);
  return (
    <div className="shell">
      <header className="topbar">
        <a href="#/" className="topbar-home" aria-label="Say Reels home">
          <Wordmark />
        </a>
        <nav>
          <a href="#/pricing" aria-current={route.page === 'pricing' ? 'page' : undefined}>
            Pricing
          </a>
          <a href="#/studio" aria-current={route.page === 'studio' ? 'page' : undefined}>
            Your reels
          </a>
        </nav>
      </header>
      <main>
        {route.page === 'reel' && <Editor key={route.id} id={route.id} />}
        {route.page === 'pricing' && <Pricing />}
        {(route.page === 'studio' || route.page === 'landing') && <Studio />}
      </main>
    </div>
  );
}
