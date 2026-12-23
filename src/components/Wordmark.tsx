// The mark: a small phone with a play notch, and the name set in the display face.
export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <svg viewBox="0 0 64 64" width={size * 1.1} height={size * 1.1} aria-hidden="true">
        <rect x="10" y="4" width="44" height="56" rx="9" fill="currentColor" />
        <path d="M24 22v20l17-10z" fill="var(--flare)" />
      </svg>
      <span>
        Say<span className="wordmark-light">Reels</span>
      </span>
    </span>
  );
}
