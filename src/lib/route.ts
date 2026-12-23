import { useEffect, useState } from 'react';

// Hash routes, so the app works on GitHub Pages without a server rewriting paths.
//   #/            landing
//   #/studio      your reels
//   #/reel/<id>   the editor
//   #/pricing
export type Route =
  | { page: 'landing' }
  | { page: 'studio' }
  | { page: 'reel'; id: string }
  | { page: 'pricing' };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'studio') return { page: 'studio' };
  if (parts[0] === 'reel' && parts[1]) return { page: 'reel', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'pricing') return { page: 'pricing' };
  return { page: 'landing' };
}

export const href = (r: Route): string =>
  r.page === 'landing' ? '#/' : r.page === 'reel' ? `#/reel/${encodeURIComponent(r.id)}` : `#/${r.page}`;

export const go = (r: Route) => {
  location.hash = href(r);
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseRoute(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
