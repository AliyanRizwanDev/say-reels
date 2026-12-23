import { useEffect, useRef } from 'react';

/** Bars for the voice, with a playhead and optional beat marks. Click to seek. */
export function Waveform({
  data,
  duration,
  time = 0,
  marks = [],
  onSeek,
}: {
  data: number[];
  duration: number;
  time?: number;
  marks?: number[];
  onSeek?: (sec: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    g.clearRect(0, 0, w, h);
    const bw = w / data.length;
    const played = duration ? time / duration : 0;
    data.forEach((v, i) => {
      const bh = Math.max(2, v * (h - 8));
      g.fillStyle = i / data.length < played ? '#FF5A1F' : '#141210';
      g.fillRect(i * bw + 0.5, (h - bh) / 2, Math.max(1, bw - 1.5), bh);
    });
    g.fillStyle = '#5C5650';
    for (const m of marks) if (duration) g.fillRect((m / duration) * w, 0, 1, h);
  }, [data, duration, time, marks]);

  return (
    <canvas
      ref={ref}
      className="waveform"
      role="img"
      aria-label="Voice waveform"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek?.(((e.clientX - r.left) / r.width) * duration);
      }}
    />
  );
}
