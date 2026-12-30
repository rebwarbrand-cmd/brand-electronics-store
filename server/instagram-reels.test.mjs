import assert from "node:assert/strict";
import test from "node:test";
import { loadFeed } from "./supabase/functions/instagram-reels/feed.ts";

const profile = { username: "brand_electronic_ranya", id: "12345" };

test("only the configured company account can supply videos", async () => {
  const pages = [{ data: [{ id: "999" }] }, { username: "other" }];
  await assert.rejects(loadFeed("mock", async () => Response.json(pages.shift())), /Unexpected Instagram account/);
});

test("combines pages, sorts videos newest first and keeps post links for restricted album clips", async () => {
  const clip = {
    id: "123", media_type: "VIDEO", media_url: "https://example.com/test.mp4",
    permalink: "https://www.instagram.com/reel/one/", timestamp: "2026-01-01",
  };
  const album = {
    id: "album", media_type: "CAROUSEL_ALBUM", timestamp: "2026-01-02",
    permalink: "https://www.instagram.com/p/album/",
    children: { data: [{ id: "albumvideo", media_type: "VIDEO" }, { id: "other", media_type: "IMAGE" }] },
  };
  const pages = [
    { data: [{ id: "999" }, { id: profile.id }] },
    { username: "other" },
    profile,
    { data: [clip, { id: "image", media_type: "IMAGE" }], paging: { next: "ignored", cursors: { after: "next" } } },
    { data: [clip, album] },
  ];
  const paths = ["me/assigned_instagram_accounts", "999", profile.id, "12345/media", "12345/media"];
  const data = await loadFeed("mock", async (url, options) => {
    assert.equal(url.origin, "https://graph.facebook.com");
    assert.equal(url.pathname, `/v27.0/${paths.shift()}`);
    assert.equal(options.headers.Authorization, "Bearer mock");
    if (pages.length === 1) assert.equal(url.searchParams.get("after"), "next");
    return Response.json(pages.shift());
  });
  assert.deepEqual(data.map(d => d.id), ["ig-albumvideo", "ig-123"]);
  assert.equal(data[0].videoUrl, undefined);
  assert.equal(data[0].url, album.permalink);
  assert.equal(data[1].videoUrl, clip.media_url);
  assert.ok(!JSON.stringify(data).includes("mock"));
});
