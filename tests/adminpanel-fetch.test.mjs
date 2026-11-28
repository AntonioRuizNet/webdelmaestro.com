import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('coalesces concurrent requests and keeps the date publication rule', async () => {
  const source = await readFile(new URL('../lib/adminpanel.js', import.meta.url), 'utf8');
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  let now = 100000;
  Date.now = () => now;
  const originalKey = process.env.SITE_KEY;
  process.env.SITE_KEY = 'test-key';
  let calls = 0;
  let fail = false;
  globalThis.fetch = async () => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 10));
    if (fail) throw new Error('network unavailable');
    return { ok: true, json: async () => ({ articles: [
      { title: 'Publicado', slug: 'publicado', publishedAt: '2026-01-01T00:00:00Z' },
      { title: 'Sin fecha', slug: 'sin-fecha', publishedAt: null },
    ] }) };
  };
  try {
    const { getPublishedArticles } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
    const [first, second] = await Promise.all([getPublishedArticles(), getPublishedArticles()]);
    assert.equal(calls, 1);
    assert.deepEqual(first.map(article => article.slug), ['publicado']);
    assert.deepEqual(second, first);
    await getPublishedArticles();
    assert.equal(calls, 1, 'requests within the short cache period should be reused');
    now += 60001;
    await getPublishedArticles();
    assert.equal(calls, 2, 'the cache must expire');
    now += 60001;
    fail = true;
    await assert.rejects(getPublishedArticles(), /network unavailable/);
    fail = false;
    assert.equal((await getPublishedArticles()).length, 1, 'a failed request must not block a retry');
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    if (originalKey === undefined) delete process.env.SITE_KEY;
    else process.env.SITE_KEY = originalKey;
  }
});
