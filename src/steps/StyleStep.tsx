import { useEffect, useRef } from 'react';
import type { Style, TemplateId } from '../lib/reel.ts';
import { drawFrame, ensureFonts, H, paint, TEMPLATES, W, type Scene } from '../render/scene.ts';
import type { StepProps } from '../pages/Editor.tsx';

const ACCENTS = [
  { name: 'Highlighter', value: '#FFD23F' },
  { name: 'Flare', value: '#FF5A1F' },
  { name: 'Mint', value: '#5BE3A8' },
  { name: 'Sky', value: '#6FC3FF' },
  { name: 'Pink', value: '#FF7AC6' },
];

/** A still of one template on a sample phrase, drawn by the real renderer. */
function TemplateSample({ id, style }: { id: TemplateId; style: Style }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    void ensureFonts().then(() => {
      const c = ref.current;
      if (!live || !c) return;
      const g = c.getContext('2d')!;
      const scale = c.width / W;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      const t = TEMPLATES.find((x) => x.id === id)!;
      const words = ['Nobody', 'tells', 'you', 'this', 'about', 'sleep'].slice(0, Math.max(1, Math.min(t.maxWords, 6)));
      const scene: Scene = {
        duration: 3,
        beats: [{ start: 0, end: 3, visual: { kind: 'paint', paint: 'sea' } }],
        groups: [{ beat: 1, start: 0, end: 3, words: words.map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.28, emphasis: false, beat: 1 })) }],
        hook: null,
        style: { ...style, template: id, captionY: 0.5 },
        watermark: false,
      };
      paint(g, 'sea');
      drawFrame(g, scene, Math.min(0.45, (words.length - 1) * 0.3 + 0.2), () => null);
    });
    return () => {
      live = false;
    };
  }, [id, style]);
  return <canvas ref={ref} width={W / 6} height={H / 6} className="template-sample" aria-hidden="true" />;
}

export function StyleStep({ reel, update, next, pro }: StepProps) {
  const style = reel.style;
  const set = (s: Partial<Style>) => update((r) => ({ style: { ...r.style, ...s } }));

  return (
    <section className="step">
      <div className="step-head">
        <h2>Choose the look</h2>
      </div>

      <fieldset className="templates">
        <legend className="label">Captions</legend>
        {TEMPLATES.map((t) => (
          <label key={t.id} className={`template${style.template === t.id ? ' is-picked' : ''}`}>
            <input type="radio" name="template" className="visually-hidden" checked={style.template === t.id} onChange={() => set({ template: t.id })} />
            <TemplateSample id={t.id} style={style} />
            <span className="template-name">
              {t.name} {t.pro && !pro && <span className="tag tag-pro">Pro</span>}
            </span>
            <span className="muted template-blurb">{t.blurb}</span>
          </label>
        ))}
      </fieldset>
      {TEMPLATES.find((t) => t.id === style.template)?.pro && !pro && (
        <p className="note note-warn">
          Sticker and Story are part of Pro. You can try them in the preview; exporting with them needs a licence.{' '}
          <a href="#/pricing">See Pro</a>
        </p>
      )}

      <div className="field">
        <span className="label">Word colour</span>
        <div className="row">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              type="button"
              className="swatch swatch-lg"
              style={{ background: a.value }}
              aria-label={a.name}
              aria-pressed={style.accent.toUpperCase() === a.value}
              onClick={() => set({ accent: a.value })}
            />
          ))}
          <label className="custom-colour">
            <input type="color" value={style.accent} onChange={(e) => set({ accent: e.target.value.toUpperCase() })} />
            <span className="mono">{style.accent}</span>
          </label>
        </div>
      </div>

      <div className="field">
        <label className="label" htmlFor="captionY">
          Caption height
        </label>
        <input
          id="captionY"
          type="range"
          min={0.35}
          max={0.78}
          step={0.01}
          value={style.captionY}
          onChange={(e) => set({ captionY: Number(e.target.value) })}
          className="range"
        />
        <span className="muted">Keep captions above the bottom fifth: Reels, TikTok and Shorts put buttons and your caption there.</span>
      </div>

      <div className="toggles">
        <label className="toggle">
          <input type="checkbox" checked={style.hookCard} onChange={(e) => set({ hookCard: e.target.checked })} />
          <span>
            <strong>Hook card</strong>
            <span className="muted">Shows the first line as a sticker for the first two seconds.</span>
          </span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={style.motion} onChange={(e) => set({ motion: e.target.checked })} />
          <span>
            <strong>Slow zoom</strong>
            <span className="muted">Pushes in on each picture so still images do not feel frozen.</span>
          </span>
        </label>
      </div>

      <div className="step-foot">
        <button className="btn btn-primary" onClick={next}>
          Next: export
        </button>
      </div>
    </section>
  );
}
