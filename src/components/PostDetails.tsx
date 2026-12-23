import { useState } from 'react';
import type { Reel } from '../lib/reel.ts';

type Post = NonNullable<Reel['post']>;

const LIMITS = { title: 100, caption: 2200 };

/** Title, caption and hashtags for posting, each with its own copy button. Filled from the chatbot answer. */
export function PostDetails({ reel, hook, update }: { reel: Reel; hook: string; update: (c: Partial<Reel>) => void }) {
  const post: Post = reel.post ?? { title: reel.title === 'Untitled reel' ? '' : reel.title, caption: hook, hashtags: '' };
  const [copied, setCopied] = useState<string | null>(null);
  const set = (p: Partial<Post>) => update({ post: { ...post, ...p } });

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const all = [post.title, post.caption, post.hashtags].filter((x) => x.trim()).join('\n\n');
  const longTitle = post.title.length > 60;

  return (
    <section className="post-details" aria-labelledby="post-title">
      <div className="step-head">
        <h3 id="post-title">Post it</h3>
        <button className="btn" disabled={!all} onClick={() => void copy('all', all)}>
          {copied === 'all' ? 'Copied' : 'Copy all'}
        </button>
      </div>
      <p className="muted">
        {reel.post ? 'From the chatbot answer. Edit anything before you copy it.' : 'Write them here, or use "Write it with a chatbot" in step 1 and they fill in.'}
      </p>

      <div className="field">
        <div className="post-label">
          <label className="label" htmlFor="post-title-input">
            Title
          </label>
          <span className={`mono ${longTitle ? 'error' : 'muted'}`}>{post.title.length}/60</span>
          <button className="btn btn-quiet post-copy" disabled={!post.title} onClick={() => void copy('title', post.title)}>
            {copied === 'title' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <input id="post-title-input" type="text" maxLength={LIMITS.title} value={post.title} onChange={(e) => set({ title: e.target.value })} />
        <span className="muted post-hint">The Shorts title. On Reels and TikTok, put it on the cover.{longTitle ? ' Over 60 characters gets cut off in search.' : ''}</span>
      </div>

      <div className="field">
        <div className="post-label">
          <label className="label" htmlFor="post-caption">
            Caption
          </label>
          <span className="mono muted">{post.caption.length}</span>
          <button className="btn btn-quiet post-copy" disabled={!post.caption} onClick={() => void copy('caption', post.caption)}>
            {copied === 'caption' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <textarea id="post-caption" rows={3} maxLength={LIMITS.caption} value={post.caption} onChange={(e) => set({ caption: e.target.value })} />
      </div>

      <div className="field">
        <div className="post-label">
          <label className="label" htmlFor="post-tags">
            Hashtags
          </label>
          <span className="mono muted">{post.hashtags.split(/\s+/).filter((t) => t.startsWith('#')).length}</span>
          <button className="btn btn-quiet post-copy" disabled={!post.hashtags} onClick={() => void copy('tags', post.hashtags)}>
            {copied === 'tags' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <input id="post-tags" type="text" placeholder="#sleep #health #sleepscience" value={post.hashtags} onChange={(e) => set({ hashtags: e.target.value })} />
      </div>
    </section>
  );
}
