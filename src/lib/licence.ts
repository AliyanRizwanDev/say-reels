// Pro licence keys, sold through Lemon Squeezy (merchant of record, so VAT and invoices are handled there).
//
// The License API needs no secret, so the static site talks to it directly:
//   activate  once per browser, which counts against the key's activation limit
//   validate  again every 7 days while online; offline, a licence stays on for 30 days after the last check
// Keys are stored in localStorage on this device only.
import { useSyncExternalStore } from 'react';
import { CONFIG } from '../config.ts';
import { useAdmin } from './admin.ts';

const API = 'https://api.lemonsqueezy.com/v1/licenses';
const STORE_KEY = 'say-reels.licence';
const RECHECK_MS = 7 * 24 * 3600 * 1000;
const GRACE_MS = 30 * 24 * 3600 * 1000;

export interface Licence {
  key: string;
  instanceId: string;
  email: string | null;
  checkedAt: number;
}

interface LsMeta {
  store_id: number;
  product_id: number;
  customer_email?: string;
}

interface LsResponse {
  activated?: boolean;
  valid?: boolean;
  error?: string | null;
  license_key?: { status: string };
  instance?: { id: string } | null;
  meta?: LsMeta;
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(): Licence | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Licence) : null;
  } catch {
    return null;
  }
}

let cached = read();

function write(l: Licence | null) {
  cached = l;
  if (l) localStorage.setItem(STORE_KEY, JSON.stringify(l));
  else localStorage.removeItem(STORE_KEY);
  emit();
}

async function call(path: 'activate' | 'validate' | 'deactivate', body: Record<string, string>): Promise<LsResponse> {
  let res: Response;
  try {
    res = await fetch(`${API}/${path}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body),
    });
  } catch {
    throw new Error('Could not reach the licence server. Check your connection and try again.');
  }
  return (await res.json().catch(() => ({ error: `The licence server answered ${res.status}.` }))) as LsResponse;
}

/** Refuses keys sold by another store or for another product. */
function ours(meta: LsMeta | undefined): boolean {
  if (!meta) return false;
  if (CONFIG.storeId && meta.store_id !== CONFIG.storeId) return false;
  if (CONFIG.productId && meta.product_id !== CONFIG.productId) return false;
  return true;
}

export async function activate(rawKey: string): Promise<void> {
  const key = rawKey.trim();
  if (!/^[A-Za-z0-9-]{16,}$/.test(key)) throw new Error('That does not look like a licence key. It is in the email from Lemon Squeezy.');
  const name = `Say Reels, ${navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)/)?.[1] ?? 'browser'}, ${new Date().toISOString().slice(0, 10)}`;
  const r = await call('activate', { license_key: key, instance_name: name });
  if (!r.activated || !r.instance) {
    const msg = r.error ?? 'The key was not accepted.';
    if (/limit/i.test(msg)) throw new Error('This key is already active on the most devices it allows. Deactivate it on an old browser first.');
    if (/not found/i.test(msg)) throw new Error('That key was not found. Copy it again from your receipt email.');
    if (/expired|disabled/i.test(msg)) throw new Error('That key is no longer active. Reply to your receipt email and it will be sorted out.');
    throw new Error(msg.endsWith('.') ? msg : `${msg}.`);
  }
  if (!ours(r.meta)) {
    await call('deactivate', { license_key: key, instance_id: r.instance.id });
    throw new Error('This key is for a different product.');
  }
  write({ key, instanceId: r.instance.id, email: r.meta?.customer_email ?? null, checkedAt: Date.now() });
}

export async function deactivate(): Promise<void> {
  const l = cached;
  if (!l) return;
  await call('deactivate', { license_key: l.key, instance_id: l.instanceId }).catch(() => undefined);
  write(null);
}

/** Checks the stored licence again when it is due. Network errors keep it on within the grace period. */
export async function recheck(): Promise<void> {
  const l = cached;
  if (!l || Date.now() - l.checkedAt < RECHECK_MS) return;
  try {
    const r = await call('validate', { license_key: l.key, instance_id: l.instanceId });
    if (r.valid && ours(r.meta)) write({ ...l, checkedAt: Date.now() });
    else if (r.valid === false) write(null);
  } catch {
    if (Date.now() - l.checkedAt > GRACE_MS) write(null);
  }
}

export const isPro = (l: Licence | null = cached) => !!l && Date.now() - l.checkedAt < GRACE_MS;

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORE_KEY) {
      cached = read();
      fn();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
};

export function useLicence(): { licence: Licence | null; pro: boolean; admin: boolean } {
  const licence = useSyncExternalStore(subscribe, () => cached);
  const admin = useAdmin();
  return { licence, pro: admin || isPro(licence), admin };
}
