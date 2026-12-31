import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("loads and caches business images and SEO with safe fallbacks", async () => {
  const source = await readFile(new URL("../lib/site-config.js", import.meta.url), "utf8");
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.SITE_KEY;
  process.env.SITE_KEY = "test-key";
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(url);
    if (url.endsWith("/business")) return { ok: true, json: async () => ({ business: { logoUrl: "/api/media/logo.png", faviconUrl: "javascript:alert(1)" } }) };
    if (url.endsWith("/tools")) return { ok: true, json: async () => ({ tools: { courses: true } }) };
    return { ok: true, json: async () => ({ seoTitle: " Título SEO ", seoDescription: " Descripción SEO " }) };
  };
  try {
    const { getSiteConfig } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
    const [config, second] = await Promise.all([getSiteConfig(), getSiteConfig()]);
    assert.equal(calls.length, 3);
    assert.equal(config.courses, true);
    assert.equal(config.logoUrl, "https://adminpanel.antonioruiz.net/api/media/logo.png");
    assert.equal(config.faviconUrl, null);
    assert.equal(config.seoTitle, "Título SEO");
    assert.equal(config.seoDescription, "Descripción SEO");
    assert.deepEqual(second, config);
    await getSiteConfig();
    assert.equal(calls.length, 3);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.SITE_KEY; else process.env.SITE_KEY = originalKey;
  }
});
