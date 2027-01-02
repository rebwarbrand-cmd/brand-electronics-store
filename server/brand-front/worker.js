// brand-front — edge proxy binding brandelectronic.store to the Pages store.
// Why this exists: the Cloudflare Pages API attach does not create DNS records (dashboard-only
// behavior) and the account OAuth token lacks Zone DNS Edit, so the Pages custom-domain entries
// pend forever. Worker custom domains DO wire DNS automatically via the workers API, which the
// token can write — so this worker holds the hostnames and proxies to the Pages deployment.
const UPSTREAM = 'https://brand-electronic.pages.dev';
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = UPSTREAM + url.pathname + url.search;
    return fetch(new Request(target, request));
  },
};
