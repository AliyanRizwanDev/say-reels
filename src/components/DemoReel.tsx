import { useEffect, useMemo, useRef, useState } from 'react';
import { spreadTiming } from '../lib/align.ts';
import { DEFAULT_STYLE, type PaintId, type TemplateId } from '../lib/reel.ts';
import { parseScript } from '../lib/script.ts';
import { groupWords } from '../render/captions.ts';
import { drawFrame, ensureFonts, H, TEMPLATES, W, type Scene } from '../render/scene.ts';

const SCRIPT = `[excited] Your voice is the hook.
Write a few lines and read them out.
Every word lands on screen as you say it.
Pick a look, press export.
[smile] That is a reel.`;

const PAINTS: PaintId[] = ['ink', 'sea', 'flare', 'grid', 'sun'];
const ORDER: TemplateId[] = ['pop', 'boxed', 'karaoke', 'serif'];

/** A silent reel on a loop, drawn by the real renderer. Each loop shows another caption look. */
export function DemoReel({ scale = 0.4 }: { scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [loop, setLoop] = useState(0);
  const template = ORDER[loop % ORDER.length];

  const scene = useMemo<Scene>(() => {
    const parsed = parseScript(SCRIPT);
    const duration = parsed.estimatedSec + 0.8;
    const words = spreadTiming(parsed, duration);
    let k = 0;
    const beats = parsed.beats.map((b, i) => {
      const first = words[k], last = words[k + b.words.length - 1];
      k += b.words.length;
      return { start: i === 0 ? 0 : first.start, end: last.end, visual: { kind: 'paint' as const, paint: PAINTS[i % PAINTS.length] } };
    });
    beats.forEach((b, i) => (b.end = beats[i + 1]?.start ?? duration));
    const maxWords = TEMPLATES.find((t) => t.id === template)!.maxWords;
    return {
      duration,
      beats,
      groups: groupWords(parsed, words, maxWords),
      hook: parsed.beats[0].text,
      style: { ...DEFAULT_STYLE, template, accent: '#FFD23F' },
      watermark: false,
    };
  }, [template]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let t0 = performance.now();
    let on = true;
    void ensureFonts().then(() => {
      const draw = () => {
        if (!on) return;
        const t = still ? 2.2 : (performance.now() - t0) / 1000;
        if (t >= scene.duration) {
          t0 = performance.now();
          setLoop((l) => l + 1);
          return;
        }
        g.setTransform(scale, 0, 0, scale, 0, 0);
        drawFrame(g, scene, t, () => null);
        if (!still) raf = requestAnimationFrame(draw);
      };
      draw();
    });
    return () => {
      on = false;
      cancelAnimationFrame(raf);
    };
  }, [scene, scale]);

  return (
    <figure className="demo">
      <div className="reel-frame">
        <canvas ref={ref} width={W * scale} height={H * scale} aria-label="A sample reel made with Say Reels" role="img" />
      </div>
      <figcaption className="mono muted">
        Rendered live in your browser. Look: {TEMPLATES.find((t) => t.id === template)!.name}
      </figcaption>
    </figure>
  );
}
