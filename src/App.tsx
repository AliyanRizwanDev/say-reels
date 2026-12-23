import { Wordmark } from './components/Wordmark.tsx';
import { Editor } from './pages/Editor.tsx';
import { Studio } from './pages/Studio.tsx';
import { useRoute } from './lib/route.ts';
import './styles/app.css';
import './styles/editor.css';

export function App() {
  const route = useRoute();
  return (
    <div className="shell">
      <header className="topbar">
        <a href="#/" className="topbar-home" aria-label="Say Reels home">
          <Wordmark />
        </a>
        <nav>
          <a href="#/studio" aria-current={route.page === 'studio' ? 'page' : undefined}>
            Your reels
          </a>
        </nav>
      </header>
      <main>
        {route.page === 'reel' && <Editor key={route.id} id={route.id} />}
        {route.page !== 'reel' && <Studio />}
      </main>
    </div>
  );
}
