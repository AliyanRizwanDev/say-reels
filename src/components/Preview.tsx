import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtTime } from '../lib/audio.ts';
import type { Reel } from '../lib/reel.ts';
import type { ParsedScript } from '../lib/script.ts';
import { blobUrl } from '../lib/store.ts';
import { buildScene } from '../render/build.ts';
import { pauseAllVideos, previewSources } from '../render/media.ts';
import { drawFrame, ensureFonts, H, W } from '../render/scene.ts';

const SCALE = 0.5; // the preview draws at 540x960 and the browser scales it

/** The reel, playing in a phone frame, drawn by the same code as the export. */
export function Preview({ reel, parsed, watermark }: { reel: Reel; parsed: ParsedScript; watermark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [fonts, setFonts] = useState(false);
  const clock = useRef({ t: 0, at: 0 });
  const scene = useMemo(() => buildScene(reel, parsed, { watermark }), [reel, parsed, watermark]);

  useEffect(() => {
    void ensureFonts().then(() => setFonts(true));
  }, []);

  useEffect(() => {
    setUrl(null);
    if (reel.voice) blobUrl(reel.voice.blob).then(setUrl);
  }, [reel.voice]);

  // draw loop: follows the voice when there is one, a clock otherwise
  useEffect(() => {
    const c = canvas.current;
    if (!c || !scene) return;
    const g = c.getContext('2d')!;
    const sources = previewSources(scene, () => playing);
    let raf = 0;
    const draw = () => {
      let t: number;
      if (audio.current && url) t = audio.current.currentTime;
      else t = playing ? clock.current.t + (performance.now() - clock.current.at) / 1000 : clock.current.t;
      if (!url && playing && t >= scene.duration) {
        setPlaying(false);
        clock.current = { t: 0, at: performance.now() };
        t = 0;
      }
      g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      drawFrame(g, scene, t, sources);
      setTime(t);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [scene, playing, url, fonts]);

  useEffect(() => () => pauseAllVideos(), []);

  const toggle = () => {
    if (url && audio.current) {
      if (audio.current.paused) void audio.current.play();
      else audio.current.pause();
      return;
    }
    clock.current = { t: playing ? clock.current.t + (performance.now() - clock.current.at) / 1000 : clock.current.t, at: performance.now() };
    setPlaying((p) => !p);
  };

  const seek = (sec: number) => {
    if (url && audio.current) audio.current.currentTime = sec;
    clock.current = { t: sec, at: performance.now() };
  };

  const duration = scene?.duration ?? 0;

  return (
    <div className="preview">
      <div className="reel-frame">
        {scene ? (
          <canvas ref={canvas} width={W * SCALE} height={H * SCALE} onClick={toggle} aria-label="Reel preview, click to play or pause" />
        ) : (
          <div className="reel-placeholder">
            <p>Your hook shows here</p>
          </div>
        )}
      </div>
      {url && (
        <audio
          ref={audio}
          src={url}
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            pauseAllVideos();
          }}
          onEnded={() => setPlaying(false)}
        />
      )}
      {scene && (
        <div className="preview-bar">
          <button className="btn btn-primary preview-play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.01}
            value={Math.min(time, duration)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Position"
          />
          <span className="mono muted">{fmtTime(time)}</span>
        </div>
      )}
      {!reel.voice && scene && <p className="muted preview-hint">Silent preview at reading pace. Add your voice in step 2.</p>}
    </div>
  );
}
