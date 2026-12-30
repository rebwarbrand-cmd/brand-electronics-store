type Media = {
  id: string;
  media_type: string;
  caption?: string;
  permalink?: string;
  thumbnail_url?: string;
  media_url?: string;
  timestamp?: string;
  children?: { data: Media[] };
};

type Page = { data: Media[]; paging?: { next?: string; cursors?: { after?: string } } };
const account = "brand_electronic_ranya";

export async function loadFeed(token: string, request = fetch) {
  const signal = AbortSignal.timeout(12000);
  async function graph(path: string, params: Record<string, string>) {
    const url = new URL(`https://graph.facebook.com/v27.0/${path}`);
    url.search = new URLSearchParams(params).toString();
    const response = await request(url, {
      signal,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`Instagram HTTP ${response.status}`);
    return response.json();
  }

  // Unified Login's /me is the integration system user, not the Instagram profile.
  const assigned = await graph("me/assigned_instagram_accounts", { fields: "id", limit: "100" });
  let accountId: string | undefined;
  for (const { id } of assigned.data) {
    if (typeof id !== "string" || !/^\d+$/.test(id)) continue;
    const profile = await graph(id, { fields: "username" });
    if (profile.username?.toLowerCase() === account) {
      accountId = id;
      break;
    }
  }
  if (!accountId) throw new Error("Unexpected Instagram account");

  const posts: Media[] = [];
  let after = "";
  // Bound upstream work and never forward Meta's paging URLs (they may contain credentials).
  for (let i = 0; i < 3; i++) {
    const page: Page = await graph(`${accountId}/media`, {
      fields: "id,media_type,caption,permalink,timestamp,thumbnail_url,media_url,children{id,media_type,media_url,thumbnail_url}",
      limit: "50",
      ...(after ? { after } : {}),
    });
    posts.push(...page.data);
    after = page.paging?.cursors?.after ?? "";
    if (!page.paging?.next || !after) break;
  }

  const seen = new Set<string>();
  const date = (post: Media) => Date.parse(post.timestamp ?? "") || 0;
  return posts.sort((a, b) => date(b) - date(a)).flatMap(post => {
    const url = post.permalink;
    if (!url || !/^https:\/\/(www\.)?instagram\.com\//i.test(url)) return [];
    const clips = post.media_type === "CAROUSEL_ALBUM" ? post.children?.data ?? [] : [post];
    return clips.flatMap(clip => {
      if (clip.media_type !== "VIDEO" || seen.has(clip.id)) return [];
      seen.add(clip.id);
      return [{
        id: `ig-${clip.id}`,
        title: post.caption?.trim().slice(0, 350) ?? "",
        url,
        thumbnail: clip.thumbnail_url?.startsWith("https://") ? clip.thumbnail_url : undefined,
        videoUrl: clip.media_url?.startsWith("https://") ? clip.media_url : undefined,
      }];
    });
  });
}
