// Settings that change per deployment. Set them as VITE_ variables at build time (see .env.example);
// the GitHub Pages workflow reads them from the repository's Actions variables.
const env = import.meta.env;

export const CONFIG = {
  /** Lemon Squeezy checkout link for the Pro product. Empty: the Get Pro button explains Pro is not on sale yet. */
  checkoutUrl: (env.VITE_CHECKOUT_URL as string | undefined) ?? '',
  /** Licence keys from any other store or product are refused. */
  storeId: Number(env.VITE_LS_STORE_ID) || null,
  productId: Number(env.VITE_LS_PRODUCT_ID) || null,
  price: (env.VITE_PRO_PRICE as string | undefined) || '\u20ac24',
  /** Base URL of a proxy that adds the Pexels API key (see docs/LAUNCH.md). Empty: Pexels is skipped. */
  mediaProxy: ((env.VITE_MEDIA_PROXY as string | undefined) ?? '').replace(/\/$/, ''),
  /** Public repository, linked from the footer. */
  repoUrl: (env.VITE_REPO_URL as string | undefined) || 'https://github.com/AliyanRizwanDev/say-reels',
};
