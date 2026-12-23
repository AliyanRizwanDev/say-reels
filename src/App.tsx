import { Wordmark } from './components/Wordmark.tsx';
import { useRoute } from './lib/route.ts';
import './styles/app.css';

export function App() {
  const route = useRoute();
  return (
    <div className="shell">
      <header className="topbar">
        <a href="#/" className="topbar-home" aria-label="Say Reels home">
          <Wordmark />
        </a>
      </header>
      <main>
        <p className="muted" style={{ padding: 24 }}>
          Page: {route.page}
        </p>
      </main>
    </div>
  );
}
