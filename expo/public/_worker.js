/**
 * Split-front router — verified against the live assets binding (probe deploy):
 *  - extensionless aliases of html files fetch fine internally (/app, /landing-index)
 *  - asking for *.html by name inside the binding yields a 308 — never do it
 *  - missing extensionless paths fall back to root index.html, so 404-probing is useless
 * Path-shape routing instead:
 *   /                     -> the landing page
 *   paths with extensions -> static assets as-is (covers /assets, /landing, favicon, AASA dir)
 *   anything else         -> the store SPA shell, so deep links boot the store
 */
export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);
    const url = new URL(request.url);
    const p = url.pathname;
    const at = (path) => env.ASSETS.fetch(new Request(new URL(path, url), request));
    if (p === '/' || p === '/index' || p === '/index.html') return at('/landing-index');
    if (p.startsWith('/.well-known/')) return env.ASSETS.fetch(request);
    const last = p.split('/').pop() || '';
    if (last.includes('.')) return env.ASSETS.fetch(request);
    return at('/app');
  },
};
