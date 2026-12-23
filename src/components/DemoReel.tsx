import { useEffect, useMemo, useRef, useState } from 'react';
import { spreadTiming } from '../lib/align.ts';
import { DEFAULT_STYLE, type TemplateId } from '../lib/reel.ts';
import { parseScript } from '../lib/script.ts';
import { groupWords } from '../render/captions.ts';
import { drawFrame, ensureFonts, H, TEMPLATES, W, type Scene } from '../render/scene.ts';

interface Sample {
  id: string;
  niche: string;
  handle: string;
  caption: string;
  counts: [string, string, string];
  template: TemplateId;
  accent: string;
  script: string;
}

// Three reels the way a faceless account would post them. The photos are CC0 or public domain,
// listed in public/demo/CREDITS.md, and each line of a script gets the photo with the same number.
const SAMPLES: Sample[] = [
  {
    id: 'nature',
    niche: 'Animal facts',
    handle: 'weird.animal.facts',
    caption: 'Three hearts and one of them quits',
    counts: ['48.2K', '912', '3.1K'],
    template: 'pop',
    accent: '#FFD23F',
    script: `Octopuses have *three* hearts.
Two of them pump blood through the gills.
The third one stops when they swim.
That is why they would rather crawl.
Follow for one weird animal a day.`,
  },
  {
    id: 'space',
    niche: 'Space',
    handle: 'orbit.daily',
    caption: 'Good morning, again, and again',
    counts: ['126K', '2,404', '18.9K'],
    template: 'boxed',
    accent: '#FF5A1F',
    script: `Astronauts see *16* sunrises a day.
The station goes around Earth every 90 minutes.
So the Sun comes up every hour and a half.
Their clocks stay on London time anyway.
Follow for a space fact every day.`,
  },
  {
    id: 'history',
    niche: 'History',
    handle: 'moon.history',
    caption: 'Still there after 50 years',
    counts: ['77.5K', '1,368', '9,240'],
    template: 'serif',
    accent: '#FFD23F',
    script: `The Apollo 11 footprints are *still* on the Moon.
The crew launched in July 1969.
Two of them walked on the surface.
With no wind or rain, the prints could last millions of years.
About 600 million people watched it live.`,
  },
];

const photo = (id: string, n: number) => `${import.meta.env.BASE_URL}demo/${id}-${n}.jpg`;
const photos = new Map<string, Promise<HTMLImageElement>>();

/** Loads a sample's photos once; later calls get the same promise. */
function loadPhotos(s: Sample): Promise<HTMLImageElement[]> {
  const lines = s.script.split('\n').length;
  return Promise.all(
    Array.from({ length: lines }, (_, i) => {
      const url = photo(s.id, i + 1);
      let p = photos.get(url);
      if (!p) {
        const img = new Image();
        img.src = url;
        p = img.decode().then(() => img);
        photos.set(url, p);
      }
      return p;
    }),
  );
}

function sceneFor(s: Sample): Scene {
  const parsed = parseScript(s.script);
  const duration = parsed.estimatedSec + 0.8;
  const words = spreadTiming(parsed, duration);
  let k = 0;
  const beats = parsed.beats.map((b, i) => {
    const first = words[k], last = words[k + b.words.length - 1];
    k += b.words.length;
    return {
      start: i === 0 ? 0 : first.start,
      end: last.end,
      visual: { kind: 'media' as const, key: `${s.id}-${i + 1}`, w: 720, h: 1280, video: false, continuous: false },
    };
  });
  beats.forEach((b, i) => (b.end = beats[i + 1]?.start ?? duration));
  const maxWords = TEMPLATES.find((t) => t.id === s.template)!.maxWords;
  return {
    duration,
    beats,
    groups: groupWords(parsed, words, maxWords),
    hook: parsed.beats[0].text,
    style: { ...DEFAULT_STYLE, template: s.template, accent: s.accent, captionY: 0.54 },
    watermark: false,
  };
}

const Heart = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.4 5c2 0 3.6 1.2 4.4 2.6h2.4C14 6.2 15.6 5 17.6 5 21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z" />
  </svg>
);
const Bubble = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3c5.2 0 9.5 3.6 9.5 8s-4.3 8-9.5 8c-1.2 0-2.4-.2-3.5-.5L3.5 20.5l1.6-4.2C3.6 14.9 2.5 13 2.5 11c0-4.4 4.3-8 9.5-8z" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M13.5 4.5 22 12l-8.5 7.5V15C7.5 15 4.5 17 2 20.5 3 14 6.5 9.5 13.5 9z" />
  </svg>
);

/**
 * Sample reels on a loop, drawn by the same renderer the exporter uses, over real photos.
 * The feed overlay (account, counts, progress) is plain HTML and is never part of an export.
 */
export function DemoReel({ scale = 0.4 }: { scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const sample = SAMPLES[index];
  const scene = useMemo(() => sceneFor(sample), [sample]);
  const dpr = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let on = true;
    let imgs: HTMLImageElement[] = [];
    const s = scale * dpr;
    const draw = (t: number) => {
      g.setTransform(s, 0, 0, s, 0, 0);
      drawFrame(g, scene, t, (beat) => {
        const img = imgs[beat];
        return img ? { image: img, w: img.naturalWidth, h: img.naturalHeight } : null;
      });
      if (bar.current) bar.current.style.transform = `scaleX(${t / scene.duration})`;
    };
    draw(0);
    void Promise.all([ensureFonts(), loadPhotos(sample)]).then(([, loaded]) => {
      if (!on) return;
      imgs = loaded;
      // fetch the next sample's photos while this one plays
      void loadPhotos(SAMPLES[(index + 1) % SAMPLES.length]).catch(() => {});
      if (still) return draw(2.4);
      const t0 = performance.now();
      const tick = () => {
        if (!on) return;
        const t = (performance.now() - t0) / 1000;
        if (t >= scene.duration) {
          setIndex((i) => (i + 1) % SAMPLES.length);
          return;
        }
        draw(t);
        raf = requestAnimationFrame(tick);
      };
      tick();
    });
    return () => {
      on = false;
      cancelAnimationFrame(raf);
    };
  }, [scene, sample, index, scale, dpr]);

  const look = TEMPLATES.find((t) => t.id === sample.template)!.name;

  return (
    <figure className="demo">
      <div className="reel-frame demo-frame">
        <canvas
          ref={ref}
          width={Math.round(W * scale * dpr)}
          height={Math.round(H * scale * dpr)}
          aria-label={`A sample ${sample.niche.toLowerCase()} reel made with Say Reels`}
          role="img"
        />
        <div className="feed" aria-hidden="true">
          <div className="feed-actions">
            <span className="is-liked">
              <Heart />
              <span>{sample.counts[0]}</span>
            </span>
            <span>
              <Bubble />
              <span>{sample.counts[1]}</span>
            </span>
            <span>
              <Arrow />
              <span>{sample.counts[2]}</span>
            </span>
          </div>
          <div className="feed-post">
            <b>@{sample.handle}</b>
            <span>{sample.caption}</span>
          </div>
          <div className="feed-progress">
            <div ref={bar} />
          </div>
        </div>
      </div>
      <div className="demo-picker" role="tablist" aria-label="Sample reels">
        {SAMPLES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => setIndex(i)}
          >
            {s.niche}
          </button>
        ))}
      </div>
      <figcaption className="mono muted">
        Drawn live in your browser. Caption look: {look}
      </figcaption>
    </figure>
  );
}
