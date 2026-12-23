// Free-to-use pictures and clips, searched from the browser.
//
//   Openverse          openly licensed images (CC and public domain). No key, but about 10 searches a day per visitor.
//   Wikimedia Commons  images and some video, CC and public domain. No key; its search is sometimes too busy.
//   Pexels             photos and portrait video, free for commercial use. Only when a media proxy is configured
//                      (VITE_MEDIA_PROXY), because the Pexels API needs a key that cannot sit in a public page.
//
// Every source fails on its own: a busy or rate-limited source is skipped and the others still return.
import { CONFIG } from '../config.ts';

export type SourceId = 'openverse' | 'commons' | 'pexels';
export type MediaKind = 'image' | 'video';

export interface Candidate {
  /** unique across sources */
  id: string;
  source: SourceId;
  kind: MediaKind;
  /** small preview for the grid */
  thumb: string;
  /** the file to download when picked */
  full: string;
  width: number;
  height: number;
  /** seconds, for video */
  duration?: number;
  title: string;
  /** how the licence asks to be credited, empty when no credit is needed */
  credit: string;
  licence: string;
  page: string;
}

export interface SourceResult {
  source: SourceId;
  items: Candidate[];
  /** why the source returned nothing, if it failed */
  error?: string;
}

const LIMIT_KEY = 'say-reels.openverse-limited';

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, init);
  if (res.status === 429) throw new Error('used up its free searches for today');
  if (!res.ok) throw new Error(`answered ${res.status}`);
  return res.json();
}

// ---------- Openverse ----------

interface OvImage {
  id: string;
  title?: string;
  width?: number;
  height?: number;
  license: string;
  license_version?: string;
  attribution?: string;
  foreign_landing_url?: string;
}

async function openverse(query: string, kind: MediaKind, limit: number): Promise<Candidate[]> {
  if (kind === 'video') return [];
  const limited = localStorage.getItem(LIMIT_KEY);
  if (limited === new Date().toDateString()) throw new Error('used up its free searches for today');
  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${Math.min(20, limit)}&mature=false`;
    const data = (await getJson(url)) as { results: OvImage[] };
    return data.results.map((r) => ({
      id: `openverse:${r.id}`,
      source: 'openverse' as const,
      kind: 'image' as const,
      thumb: `https://api.openverse.org/v1/images/${r.id}/thumb/`,
      full: `https://api.openverse.org/v1/images/${r.id}/thumb/?full_size=true`,
      width: r.width ?? 0,
      height: r.height ?? 0,
      title: r.title ?? query,
      credit: /^(cc0|pdm)$/i.test(r.license) ? '' : (r.attribution ?? '').replace(/\s*To view a copy.*$/i, ''),
      licence: `${r.license.toUpperCase()}${r.license_version ? ` ${r.license_version}` : ''}`,
      page: r.foreign_landing_url ?? `https://openverse.org/image/${r.id}`,
    }));
  } catch (e) {
    if ((e as Error).message === 'used up its free searches for today') localStorage.setItem(LIMIT_KEY, new Date().toDateString());
    throw e;
  }
}

// ---------- Wikimedia Commons ----------

interface CommonsMeta {
  LicenseShortName?: { value: string };
  Artist?: { value: string };
  ObjectName?: { value: string };
  AttributionRequired?: { value: string };
}
interface CommonsInfo {
  url: string;
  thumburl?: string;
  width: number;
  height: number;
  mime: string;
  duration?: number;
  descriptionurl: string;
  extmetadata?: CommonsMeta;
  derivatives?: { src: string; type: string; width?: number; height?: number }[];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Commons search often answers "too busy" and then works a second later, so it gets two more tries.
async function commons(query: string, kind: MediaKind, limit: number): Promise<Candidate[]> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await commonsOnce(query, kind, limit);
    } catch (e) {
      if (attempt >= 2 || !(e as Error).message.includes('busy')) throw e;
      await wait(1000 * (attempt + 1) + Math.random() * 500);
    }
  }
}

async function commonsOnce(query: string, kind: MediaKind, limit: number): Promise<Candidate[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrsearch: kind === 'video' ? `${query} webm` : query,
    gsrnamespace: '6',
    gsrlimit: String(Math.min(50, limit * 2)),
    prop: 'videoinfo',
    viprop: 'url|size|mime|extmetadata|derivatives',
    viurlwidth: kind === 'video' ? '480' : '1080',
  });
  const data = (await getJson(`https://commons.wikimedia.org/w/api.php?${params}`)) as {
    error?: { code: string };
    query?: { pages: Record<string, { pageid: number; title: string; videoinfo?: CommonsInfo[] }> };
  };
  if (data.error) throw new Error(data.error.code.includes('busy') ? 'search busy, try again in a minute' : data.error.code);
  const pages = Object.values(data.query?.pages ?? {});
  const out: Candidate[] = [];
  for (const p of pages) {
    const i = p.videoinfo?.[0];
    if (!i) continue;
    const isVideo = i.mime.startsWith('video/');
    const isImage = /^image\/(jpeg|png|webp)$/.test(i.mime);
    if ((kind === 'video' && !isVideo) || (kind === 'image' && !isImage)) continue;
    let full = isImage ? (i.thumburl ?? i.url) : i.url;
    if (isVideo) {
      // a transcode near 720p plays everywhere and downloads quickly; the original can be 4K
      const d = (i.derivatives ?? [])
        .filter((x) => /video\/(webm|mp4)/.test(x.type) && (x.height ?? 0) >= 360 && (x.height ?? 0) <= 1080)
        .sort((a, b) => Math.abs((a.height ?? 0) - 720) - Math.abs((b.height ?? 0) - 720));
      if (d[0]) full = d[0].src;
      else if (i.width > 1920) continue;
    }
    const m = i.extmetadata ?? {};
    const licence = m.LicenseShortName?.value ?? 'See page';
    const artist = stripHtml(m.Artist?.value ?? '');
    const needsCredit = !/public domain|cc0|pd/i.test(licence);
    out.push({
      id: `commons:${p.pageid}`,
      source: 'commons',
      kind: isVideo ? 'video' : 'image',
      thumb: i.thumburl ?? i.url,
      full,
      width: i.width,
      height: i.height,
      duration: i.duration,
      title: stripHtml(m.ObjectName?.value ?? p.title.replace(/^File:|\.\w+$/g, '')),
      credit: needsCredit ? `"${p.title.replace(/^File:/, '')}"${artist ? ` by ${artist}` : ''}, ${licence}, via Wikimedia Commons` : '',
      licence,
      page: i.descriptionurl,
    });
    if (out.length >= limit) break;
  }
  return out;
}

// ---------- Pexels, through a proxy that holds the key ----------

interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  alt?: string;
  src: { portrait: string; large2x: string; medium: string };
}
interface PexelsVideo {
  id: number;
  width: number;
  height: number;
  url: string;
  duration: number;
  image: string;
  video_files: { link: string; width: number; height: number; file_type: string }[];
}

async function pexels(query: string, kind: MediaKind, limit: number): Promise<Candidate[]> {
  const base = CONFIG.mediaProxy;
  if (!base) return [];
  const path = kind === 'video' ? 'videos/search' : 'v1/search';
  const data = (await getJson(`${base}/${path}?query=${encodeURIComponent(query)}&orientation=portrait&per_page=${limit}`)) as {
    photos?: PexelsPhoto[];
    videos?: PexelsVideo[];
  };
  if (kind === 'video')
    return (data.videos ?? []).map((v) => {
      const file = v.video_files
        .filter((f) => f.file_type === 'video/mp4' && f.height >= 720)
        .sort((a, b) => Math.abs(a.height - 1920) - Math.abs(b.height - 1920))[0] ?? v.video_files[0];
      return {
        id: `pexels-v:${v.id}`,
        source: 'pexels' as const,
        kind: 'video' as const,
        thumb: v.image,
        full: file.link,
        width: file.width,
        height: file.height,
        duration: v.duration,
        title: query,
        credit: '',
        licence: 'Pexels licence',
        page: v.url,
      };
    });
  return (data.photos ?? []).map((p) => ({
    id: `pexels:${p.id}`,
    source: 'pexels' as const,
    kind: 'image' as const,
    thumb: p.src.medium,
    full: p.src.portrait,
    width: 1080,
    height: 1920,
    title: p.alt || query,
    credit: '',
    licence: 'Pexels licence',
    page: p.url,
  }));
}

const SOURCES: Record<SourceId, (q: string, k: MediaKind, n: number) => Promise<Candidate[]>> = { pexels, openverse, commons };

export const SOURCE_NAMES: Record<SourceId, string> = { pexels: 'Pexels', openverse: 'Openverse', commons: 'Wikimedia Commons' };

export interface Found {
  items: Candidate[];
  results: SourceResult[];
}

// Results for this visit, so going back to a line or running auto-pick twice costs no searches.
// Openverse gives a visitor only about ten searches a day.
const cache = new Map<string, Found>();

/**
 * Searches every source for one query, for images, videos or both, and returns up to `limit` candidates.
 * Pass `fresh` to skip the results kept from earlier in this visit.
 */
export async function searchAll(query: string, kinds: MediaKind[], limit = 30, fresh = false): Promise<Found> {
  const key = `${query.toLowerCase().trim()}|${kinds.join(',')}|${limit}`;
  const kept = cache.get(key);
  if (kept && !fresh) return kept;
  const found = await searchFresh(query, kinds, limit);
  if (found.items.length) cache.set(key, found);
  return found;
}

async function searchFresh(query: string, kinds: MediaKind[], limit: number): Promise<Found> {
  const jobs: Promise<SourceResult>[] = [];
  for (const s of Object.keys(SOURCES) as SourceId[])
    for (const k of kinds)
      jobs.push(
        SOURCES[s](query, k, limit).then(
          (items) => ({ source: s, items }),
          (e: Error) => ({ source: s, items: [], error: e.message }),
        ),
      );
  const results = await Promise.all(jobs);
  // interleave the sources so one does not crowd out the others
  const lists = results.map((r) => r.items);
  const items: Candidate[] = [];
  const seen = new Set<string>();
  for (let i = 0; items.length < limit && lists.some((l) => i < l.length); i++)
    for (const l of lists) {
      const c = l[i];
      if (c && !seen.has(c.id) && items.length < limit) {
        seen.add(c.id);
        items.push(c);
      }
    }
  return { items, results };
}
